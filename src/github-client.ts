import { fetch } from "undici";
import { CacheManager } from "./cache.js";

interface RateLimitInfo {
  remaining: number;
  resetTime: number;
  limit: number;
}

interface GitHubResponse<T> {
  data: T;
  rateLimit: RateLimitInfo;
}

export class GitHubClient {
  private baseUrl = "https://api.github.com";
  private token?: string;
  private cache: CacheManager;
  private rateLimit: RateLimitInfo = {
    remaining: 60, // Default GitHub API limit
    resetTime: 0,
    limit: 60
  };

  constructor(token: string | undefined, cache: CacheManager) {
    this.token = token;
    this.cache = cache;
  }

  private async makeRequest<T>(endpoint: string, params: Record<string, any> = {}): Promise<T> {
    // Check if we need to wait for rate limit reset
    await this.checkRateLimit();

    // Generate cache key
    const cacheKey = this.cache.generateKey(endpoint, params);
    
    // Try to get from cache first
    const cached = this.cache.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    const url = new URL(`${this.baseUrl}${endpoint}`);
    
    // Add query parameters
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });

    const headers: Record<string, string> = {
      "Accept": "application/vnd.github.v3+json",
      "User-Agent": "GitHub-MCP-Server/1.0.0",
    };

    if (this.token) {
      headers["Authorization"] = `token ${this.token}`;
    }

    try {
      const response = await fetch(url.toString(), { headers });

      // Update rate limit info
      this.updateRateLimit(response);

      if (!response.ok) {
        const errorData = await response.text();
        throw new Error(`GitHub API error: ${response.status} ${response.statusText} - ${errorData}`);
      }

      const data = await response.json();

      // Cache the response (5 minutes for most endpoints)
      const ttl = this.getCacheTTL(endpoint);
      this.cache.set(cacheKey, data, ttl);

      return data as T;
    } catch (error) {
      if (error instanceof Error && error.message.includes("rate limit")) {
        throw error;
      }
      throw new Error(`Failed to fetch from GitHub API: ${error}`);
    }
  }

  private async checkRateLimit(): Promise<void> {
    const now = Date.now();
    
    if (this.rateLimit.remaining === 0 && now < this.rateLimit.resetTime) {
      const waitTime = this.rateLimit.resetTime - now;
      console.error(`Rate limit exceeded. Waiting ${waitTime}ms before retrying...`);
      
      // Wait for rate limit reset
      await new Promise(resolve => setTimeout(resolve, waitTime + 1000));
    }
  }

  private updateRateLimit(response: any): void {
    const remaining = response.headers.get("X-RateLimit-Remaining");
    const reset = response.headers.get("X-RateLimit-Reset");
    const limit = response.headers.get("X-RateLimit-Limit");

    if (remaining !== null) {
      this.rateLimit.remaining = parseInt(remaining, 10);
    }
    
    if (reset !== null) {
      this.rateLimit.resetTime = parseInt(reset, 10) * 1000;
    }
    
    if (limit !== null) {
      this.rateLimit.limit = parseInt(limit, 10);
    }

    // Log rate limit info when low
    if (this.rateLimit.remaining <= 5) {
      console.error(`Rate limit warning: ${this.rateLimit.remaining} requests remaining. Resets at ${new Date(this.rateLimit.resetTime).toISOString()}`);
    }
  }

  private getCacheTTL(endpoint: string): number {
    // Different cache TTLs for different endpoints
    if (endpoint.includes("/search/")) {
      return 600; // 10 minutes for search results
    } else if (endpoint.includes("/issues")) {
      return 300; // 5 minutes for issues
    } else if (endpoint.includes("/repos/")) {
      return 600; // 10 minutes for repository data
    }
    return 300; // Default 5 minutes
  }

  async searchRepos(username: string, query: string = "language:javascript"): Promise<any> {
    const params = {
      q: `user:${username} ${query}`,
      sort: "updated",
      per_page: 30
    };

    return this.makeRequest<any>("/search/repositories", params);
  }

  async getRepoIssues(repo: string, state: string = "open"): Promise<any> {
    const params = {
      state,
      per_page: 30,
      sort: "created",
      direction: "desc"
    };

    return this.makeRequest<any>(`/repos/${repo}/issues`, params);
  }

  async searchCode(repo: string, query: string): Promise<any> {
    const params = {
      q: `repo:${repo} ${query}`,
      per_page: 30
    };

    return this.makeRequest<any>("/search/code", params);
  }

  getRateLimitInfo(): RateLimitInfo {
    return { ...this.rateLimit };
  }
}