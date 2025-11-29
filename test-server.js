#!/usr/bin/env node

/**
 * Test script for GitHub MCP Server
 * This script demonstrates how to use the MCP server tools programmatically
 */

const { GitHubClient } = require('./dist/github-client.js');
const { CacheManager } = require('./dist/cache.js');

// Initialize cache and GitHub client
const cache = new CacheManager();
const github = new GitHubClient(process.env.GITHUB_TOKEN, cache);

// Test configurations
const TESTS = [
  {
    name: "Search Repositories",
    run: async () => {
      console.log("Testing repository search...");
      const result = await github.searchRepos("microsoft", "language:javascript");
      console.log(`Found ${result.items?.length || 0} repositories`);
      return result;
    }
  },
  {
    name: "Get Repository Issues", 
    run: async () => {
      console.log("Testing repository issues...");
      const result = await github.getRepoIssues("microsoft/vscode", "open");
      console.log(`Found ${result.length || 0} open issues`);
      return result;
    }
  },
  // Note: Code search requires authentication, so we'll test it separately
  // {
  //   name: "Search Code",
  //   run: async () => {
  //     console.log("Testing code search...");
  //     const result = await github.searchCode("facebook/react", "TODO");
  //     console.log(`Found ${result.items?.length || 0} code results`);
  //     return result;
  //   }
  // }
];

async function runTests() {
  console.log("Starting GitHub MCP Server tests...\n");

  let passedTests = 0;
  let totalTests = 2; // Updated since we commented out search_code test

  for (const test of TESTS) {
    try {
      console.log(`\n--- ${test.name} ---`);
      const startTime = Date.now();
      const result = await test.run();
      const duration = Date.now() - startTime;
      console.log(`${test.name} completed in ${duration}ms`);
      passedTests++;
    } catch (error) {
      console.log(`${test.name} failed:`, error.message);
    }
  }

  // Show rate limit info
  const rateLimitInfo = github.getRateLimitInfo();
  console.log("\nRate Limit Information:");
  console.log(`   Remaining: ${rateLimitInfo.remaining}`);
  console.log(`   Limit: ${rateLimitInfo.limit}`);
  console.log(`   Resets at: ${new Date(rateLimitInfo.resetTime).toISOString()}`);

  console.log(`\nTest Results: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log("All tests passed! The GitHub MCP Server is working correctly.");
  } else {
    console.log("Some tests failed. Check the error messages above.");
  }

  // Cleanup
  cache.close();
  process.exit(passedTests === totalTests ? 0 : 1);
}

// Handle process termination
process.on('SIGINT', () => {
  console.log("\nTest interrupted by user");
  cache.close();
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log("\nTest terminated");
  cache.close();
  process.exit(1);
});

// Run the tests
runTests().catch(error => {
  console.error("Test suite failed:", error);
  cache.close();
  process.exit(1);
});