import fs from "fs";
import path from "path";
import crypto from "crypto";

export interface CacheEntry {
  key: string;
  data: string;
  timestamp: number;
  expiresAt: number;
}

export class CacheManager {
  private cacheDir: string;
  private defaultTTL = 300; // 5 minutes default TTL
  private cleanupInterval: NodeJS.Timeout;

  constructor(cacheDir: string = "./cache") {
    this.cacheDir = cacheDir;
    this.ensureCacheDirectory();
    
    // Clean up expired entries periodically
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 60000); // Clean up every minute
  }

  private ensureCacheDirectory(): void {
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
  }

  private getCacheFilePath(key: string): string {
    return path.join(this.cacheDir, `${key}.json`);
  }

  generateKey(endpoint: string, params: Record<string, any>): string {
    const paramString = JSON.stringify(params, Object.keys(params).sort());
    const hash = crypto.createHash("sha256").update(endpoint + paramString).digest("hex");
    return hash;
  }

  get(key: string): string | null {
    try {
      const filePath = this.getCacheFilePath(key);
      
      if (!fs.existsSync(filePath)) {
        return null;
      }

      const fileContent = fs.readFileSync(filePath, "utf8");
      const entry: CacheEntry = JSON.parse(fileContent);

      if (Date.now() > entry.expiresAt) {
        // Expired, remove it
        this.delete(key);
        return null;
      }

      return entry.data;
    } catch (error) {
      console.error("Cache get error:", error);
      return null;
    }
  }

  set(key: string, data: any, ttlSeconds: number = this.defaultTTL): void {
    try {
      const now = Date.now();
      const expiresAt = now + (ttlSeconds * 1000);
      const dataString = typeof data === "string" ? data : JSON.stringify(data);

      const entry: CacheEntry = {
        key,
        data: dataString,
        timestamp: now,
        expiresAt
      };

      const filePath = this.getCacheFilePath(key);
      fs.writeFileSync(filePath, JSON.stringify(entry), "utf8");
    } catch (error) {
      console.error("Cache set error:", error);
    }
  }

  delete(key: string): void {
    try {
      const filePath = this.getCacheFilePath(key);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error("Cache delete error:", error);
    }
  }

  private cleanup(): void {
    try {
      const files = fs.readdirSync(this.cacheDir);
      const now = Date.now();

      for (const file of files) {
        if (!file.endsWith('.json')) continue;

        const filePath = path.join(this.cacheDir, file);
        try {
          const fileContent = fs.readFileSync(filePath, "utf8");
          const entry: CacheEntry = JSON.parse(fileContent);

          if (now > entry.expiresAt) {
            fs.unlinkSync(filePath);
          }
        } catch (error) {
          // If we can't parse the file, remove it
          fs.unlinkSync(filePath);
        }
      }
    } catch (error) {
      console.error("Cache cleanup error:", error);
    }
  }

  clear(): void {
    try {
      const files = fs.readdirSync(this.cacheDir);
      for (const file of files) {
        if (file.endsWith('.json')) {
          fs.unlinkSync(path.join(this.cacheDir, file));
        }
      }
    } catch (error) {
      console.error("Cache clear error:", error);
    }
  }

  close(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
  }
}