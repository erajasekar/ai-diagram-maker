#!/bin/bash
# ========================================
# Run Complete D2 Node Analysis
# ========================================
# This script runs the complete workflow:
# 1. Fetches diagrams from database
# 2. Analyzes the fetched diagrams
# 
# Usage:
#   ./scripts/d2-node-analyzer/run-analysis.sh START_DATE END_DATE
#
# Arguments:
#   START_DATE    Start date in format DD-MM-YYYY (e.g., 01-01-2020)
#   END_DATE      End date in format DD-MM-YYYY (e.g., 31-12-2030)
#
# Examples:
#   ./scripts/d2-node-analyzer/run-analysis.sh 01-01-2020 31-12-2030
#   ./scripts/d2-node-analyzer/run-analysis.sh 01-02-2026 04-02-2026
#
# Prerequisites:
#   - DATABASE_URL environment variable set
#   - psql installed
#   - tsx (TypeScript executor) installed
# ========================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FETCH_SCRIPT="$SCRIPT_DIR/fetch-diagrams.sh"
ANALYZE_SCRIPT="$SCRIPT_DIR/analyze-d2-nodes.ts"

# Parse arguments
if [ $# -lt 2 ]; then
    echo -e "${RED}Error: Missing required arguments${NC}"
    echo ""
    echo "Usage: $0 START_DATE END_DATE"
    echo ""
    echo "Arguments:"
    echo "  START_DATE    Start date in format DD-MM-YYYY (e.g., 01-01-2020)"
    echo "  END_DATE      End date in format DD-MM-YYYY (e.g., 31-12-2030)"
    echo ""
    echo "Examples:"
    echo "  $0 01-01-2020 31-12-2030"
    echo "  $0 01-02-2026 04-02-2026"
    exit 1
fi

START_DATE_INPUT="$1"
END_DATE_INPUT="$2"

# Construct filenames
DIAGRAMS_FILE="$SCRIPT_DIR/d2-diagrams-${START_DATE_INPUT}-${END_DATE_INPUT}.txt"
ANALYSIS_FILE="$SCRIPT_DIR/d2-node-analysis-${START_DATE_INPUT}-${END_DATE_INPUT}.txt"

echo -e "${CYAN}╔════════════════════════════════════════╗${NC}"
echo -e "${CYAN}║   D2 Node Analysis - Complete Run     ║${NC}"
echo -e "${CYAN}╚════════════════════════════════════════╝${NC}"
echo ""

# Step 1: Fetch diagrams
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}STEP 1: Fetching Diagrams from Database${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

if ! bash "$FETCH_SCRIPT" "$START_DATE_INPUT" "$END_DATE_INPUT" "$DIAGRAMS_FILE"; then
    echo -e "${RED}✗ Failed to fetch diagrams${NC}"
    exit 1
fi

# Check if diagrams file exists and is not empty
if [ ! -f "$DIAGRAMS_FILE" ] || [ ! -s "$DIAGRAMS_FILE" ]; then
    echo -e "${YELLOW}⚠ No diagrams to analyze${NC}"
    exit 0
fi

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}STEP 2: Analyzing D2 Diagrams${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Check if tsx is available, otherwise use npx
if command -v tsx &> /dev/null; then
    TSX_CMD="tsx"
else
    TSX_CMD="npx tsx"
fi

if ! $TSX_CMD "$ANALYZE_SCRIPT" -i "$DIAGRAMS_FILE" -o "$ANALYSIS_FILE"; then
    echo -e "${RED}✗ Failed to analyze diagrams${NC}"
    exit 1
fi

echo ""
echo -e "${GREEN}╔════════════════════════════════════════╗${NC}"
echo -e "${GREEN}║   ✓ Analysis Complete!                ║${NC}"
echo -e "${GREEN}╚════════════════════════════════════════╝${NC}"
echo ""
echo -e "${CYAN}📁 Generated Files:${NC}"
echo -e "   1. Diagrams:  ${DIAGRAMS_FILE}"
echo -e "   2. Analysis:  ${ANALYSIS_FILE}"
echo ""
echo -e "${CYAN}💡 Tips:${NC}"
echo -e "   • Reuse the diagrams file for additional analysis"
echo -e "   • Check the analysis file for detailed node statistics"
echo -e "   • See docs/d2-node-analyzer-workflow.md for more info"
echo ""
