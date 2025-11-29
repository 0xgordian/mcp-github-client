#!/bin/bash

# GitHub MCP Server Setup Script
# This script automates the setup process for the GitHub MCP Server

set -e

echo "Setting up GitHub MCP Server..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js 18+ first."
    echo "Visit: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "Node.js version 18+ is required. You have version $(node -v)"
    exit 1
fi

echo "Node.js version $(node -v) detected"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "npm is not installed. Please install npm first."
    exit 1
fi

echo "npm detected"

# Install dependencies
echo "Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "Dependencies installed successfully"
else
    echo "Failed to install dependencies"
    exit 1
fi

# Set up environment variables
if [ ! -f .env ]; then
    echo "Setting up environment configuration..."
    cp .env.example .env
    echo "Created .env file from template"
    echo "Please edit .env file and add your GitHub username and token"
else
    echo ".env file already exists"
fi

# Build the project
echo "Building the project..."
npm run build

if [ $? -eq 0 ]; then
    echo "Project built successfully"
else
    echo "Build failed"
    exit 1
fi

# Create cache directory if it doesn't exist
if [ ! -d "cache" ]; then
    mkdir cache
    echo "Created cache directory"
fi

echo ""
echo "Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit the .env file with your GitHub username and token (optional)"
echo "2. Start the server in development mode: npm run dev"
echo "3. Or start the server in production mode: npm start"
echo ""
echo "For usage examples, see the README.md file or examples/queries.json"
echo ""
echo "Useful commands:"
echo "  npm run dev    # Start in development mode"
echo "  npm start      # Start in production mode"  
echo "  npm run build  # Build the project"
echo "  npm run clean  # Clean build directory"