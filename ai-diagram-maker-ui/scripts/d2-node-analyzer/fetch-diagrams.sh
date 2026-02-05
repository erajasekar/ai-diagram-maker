#!/bin/bash
# ========================================
# Fetch D2 Diagrams from Database
# ========================================
# This script extracts D2 diagram codes from the database for analysis
# 
# Usage:
#   ./scripts/d2-node-analyzer/fetch-diagrams.sh START_DATE END_DATE [OUTPUT_FILE]
#
# Arguments:
#   START_DATE    Start date in format DD-MM-YYYY (e.g., 01-01-2020)
#   END_DATE      End date in format DD-MM-YYYY (e.g., 31-12-2030)
#   OUTPUT_FILE   Optional output file path (default: d2-diagrams-START-END.txt)
#
# Examples:
#   ./scripts/d2-node-analyzer/fetch-diagrams.sh 01-01-2020 31-12-2030
#   ./scripts/d2-node-analyzer/fetch-diagrams.sh 01-02-2026 04-02-2026 output.txt
#
# Prerequisites:
#   - DATABASE_URL environment variable set
#   - psql installed
# ========================================

set -e  # Exit on error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SEPARATOR="---DIAGRAM_SEPARATOR---"

# Parse arguments
if [ $# -lt 2 ]; then
    echo -e "${RED}Error: Missing required arguments${NC}"
    echo ""
    echo "Usage: $0 START_DATE END_DATE [OUTPUT_FILE]"
    echo ""
    echo "Arguments:"
    echo "  START_DATE    Start date in format DD-MM-YYYY (e.g., 01-01-2020)"
    echo "  END_DATE      End date in format DD-MM-YYYY (e.g., 31-12-2030)"
    echo "  OUTPUT_FILE   Optional output file path"
    echo ""
    echo "Examples:"
    echo "  $0 01-01-2020 31-12-2030"
    echo "  $0 01-02-2026 04-02-2026 output.txt"
    exit 1
fi

START_DATE_INPUT="$1"
END_DATE_INPUT="$2"
OUTPUT_FILE="$3"

# Function to convert DD-MM-YYYY to YYYY-MM-DD
convert_date() {
    local input_date="$1"
    if [[ ! $input_date =~ ^[0-9]{2}-[0-9]{2}-[0-9]{4}$ ]]; then
        echo -e "${RED}Error: Invalid date format: $input_date${NC}"
        echo "Expected format: DD-MM-YYYY (e.g., 01-01-2020)"
        exit 1
    fi
    
    local day="${input_date:0:2}"
    local month="${input_date:3:2}"
    local year="${input_date:6:4}"
    echo "${year}-${month}-${day}"
}

# Convert dates
START_DATE=$(convert_date "$START_DATE_INPUT")
END_DATE=$(convert_date "$END_DATE_INPUT")

# Set default output file if not provided
if [ -z "$OUTPUT_FILE" ]; then
    OUTPUT_FILE="$SCRIPT_DIR/d2-diagrams-${START_DATE_INPUT}-${END_DATE_INPUT}.txt"
fi

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Fetch D2 Diagrams from Database${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo -e "${RED}✗ DATABASE_URL environment variable not set${NC}"
    echo ""
    echo "Please set your DATABASE_URL:"
    echo "  export DATABASE_URL='your-connection-string'"
    echo ""
    echo "Or load from .env file:"
    echo "  set -a && source .env.local && set +a"
    exit 1
fi
echo -e "${GREEN}✓ DATABASE_URL set${NC}"

# Check if psql is installed
if ! command -v psql &> /dev/null; then
    echo -e "${RED}✗ psql not found${NC}"
    echo ""
    echo "Please install PostgreSQL client:"
    echo "  macOS: brew install postgresql"
    echo "  Ubuntu: sudo apt-get install postgresql-client"
    exit 1
fi
echo -e "${GREEN}✓ psql installed${NC}"

# Check if python3 is installed
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}✗ python3 not found${NC}"
    echo ""
    echo "Please install Python 3:"
    echo "  macOS: brew install python3"
    echo "  Ubuntu: sudo apt-get install python3"
    exit 1
fi
echo -e "${GREEN}✓ python3 installed${NC}"
echo ""

# Display configuration
echo -e "${BLUE}Configuration:${NC}"
echo -e "  Start Date: ${START_DATE} (00:00:00 UTC)"
echo -e "  End Date:   ${END_DATE} (23:59:59 UTC)"
echo -e "  Output:     ${OUTPUT_FILE}"
echo -e "  Separator:  ${SEPARATOR}"
echo ""

# Fetch diagrams
echo -e "${YELLOW}Fetching diagrams from database...${NC}"
echo -e "${BLUE}This may take a few moments...${NC}"
echo ""

# SQL query to fetch latest diagram revisions in date range
# Note: No semicolon at end - will be wrapped in COPY command
SQL_QUERY="
WITH date_range_diagrams AS (
  -- Get distinct diagramIds where any revision was created in the date range
  SELECT DISTINCT \"diagramId\"
  FROM \"DiagramRevision\"
  WHERE \"createdAt\" >= '${START_DATE}T00:00:00Z'::timestamptz
    AND \"createdAt\" <= '${END_DATE}T23:59:59Z'::timestamptz
),
latest_revisions AS (
  -- Get latest revision for each diagram
  SELECT DISTINCT ON (\"diagramId\")
    \"diagramId\",
    \"version\",
    \"diagramCode\",
    \"createdAt\"
  FROM \"DiagramRevision\"
  WHERE \"diagramId\" IN (SELECT \"diagramId\" FROM date_range_diagrams)
    AND \"storageType\" = 'database'
    AND \"diagramCode\" IS NOT NULL
    AND \"diagramCode\" != ''
  ORDER BY \"diagramId\", \"version\" DESC
)
SELECT 
  \"diagramCode\"
FROM latest_revisions
ORDER BY \"diagramId\"
"

# Execute query and save results using COPY with custom delimiter
# Using tilde (~) as delimiter to avoid conflicts with D2 code content
echo -e "${YELLOW}Formatting output...${NC}"

PYTHON_FORMATTER="$SCRIPT_DIR/format-diagrams.py"

# Stream directly from psql through Python formatter to output file
# Use tilde (~) as delimiter instead of comma to avoid issues with commas in D2 code
# Note: CSV format with doublequote escaping (standard CSV) - quotes are escaped as ""
psql "$DATABASE_URL" -c "COPY (${SQL_QUERY}) TO STDOUT WITH (FORMAT CSV, DELIMITER '~')" | \
    python3 "$PYTHON_FORMATTER" "$SEPARATOR" "~" > "$OUTPUT_FILE"

# Check if output was created
if [ ! -f "$OUTPUT_FILE" ] || [ ! -s "$OUTPUT_FILE" ]; then
    echo -e "${RED}✗ Failed to fetch diagrams or no diagrams found${NC}"
    exit 1
fi

# Count diagrams by counting separators + 1
DIAGRAM_COUNT=$(($(grep -c "^${SEPARATOR}$" "$OUTPUT_FILE" || echo 0) + 1))

echo -e "${GREEN}✓ Diagrams fetched successfully${NC}"
echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✓ Fetch Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "📊 Statistics:"
echo -e "   Diagrams fetched: ${DIAGRAM_COUNT}"
echo -e "   Date range: ${START_DATE} to ${END_DATE}"
echo ""
echo -e "📁 Output file:"
echo -e "   ${OUTPUT_FILE}"
echo ""
echo -e "📖 Next steps:"
echo -e "   Run analysis with:"
echo -e "   tsx scripts/d2-node-analyzer/analyze-d2-nodes.ts -i \"${OUTPUT_FILE}\""
echo ""
