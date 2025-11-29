#!/bin/bash

# GitHub MCP Server - Push to GitHub Script

echo "Pushing GitHub MCP Server to GitHub..."
echo ""

# Check if repository exists on GitHub
echo "1. Creating branch and pushing..."
git branch -M main

echo ""
echo "2. Pushing to GitHub..."
echo "   Repository: https://github.com/0xgordian/mcp-github-client"
echo ""

# Try to push - this will prompt for credentials if needed
if git push -u origin main; then
    echo ""
    echo "Successfully pushed to GitHub!"
    echo ""
    echo "Your repository is live at:"
    echo "   https://github.com/0xgordian/mcp-github-client"
    echo ""
    echo "What's included:"
    echo "   - Complete MCP server for GitHub API"
    echo "   - TypeScript source code"
    echo "   - Setup scripts and documentation"
    echo "   - Test suite and examples"
    echo "   - File-based caching system"
    echo ""
    echo "Next steps:"
    echo "   1. Visit your repository on GitHub"
    echo "   2. Add a GitHub token to .env for higher rate limits"
    echo "   3. Share with others or use it in your projects!"
else
    echo ""
    echo "Push failed. This usually means:"
    echo "   - Repository doesn't exist on GitHub yet"
    echo "   - Need to authenticate with GitHub"
    echo ""
    echo "Solution:"
    echo "   1. Create repository at: https://github.com/new"
    echo "      - Name: mcp-github-client"
    echo "      - Public: Yes"
    echo "      - DON'T initialize with README"
    echo "   2. Then run this script again"
    echo ""
    echo "For easier authentication:"
    echo "   1. Create GitHub token at: https://github.com/settings/tokens"
    echo "   2. Use this push format:"
    echo "      git remote set-url origin https://[TOKEN]@github.com/0xgordian/mcp-github-client.git"
    echo "      git push -u origin main"
fi