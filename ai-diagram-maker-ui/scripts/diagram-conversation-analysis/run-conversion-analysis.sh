#!/bin/bash
# ========================================
# Run Conversion Analysis
# ========================================
# This script extracts data from the database and runs analysis
# 
# Usage:
#   ./scripts/run-conversion-analysis.sh [--force-export]
#
# Options:
#   --force-export    Force re-export data even if CSV exists
#
# Prerequisites:
#   - DATABASE_URL environment variable set
#   - psql installed
#   - Python 3 with pandas installed
# ========================================

set -e  # Exit on error

# Parse command line arguments
FORCE_EXPORT=false
for arg in "$@"; do
    case $arg in
        --force-export)
            FORCE_EXPORT=true
            shift
            ;;
        *)
            ;;
    esac
done

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$(dirname "$SCRIPT_DIR")")"
DATA_DIR="$PROJECT_ROOT/data"
SQL_FILE="$SCRIPT_DIR/sql-queries/user-conversion-analysis.sql"
OUTPUT_CSV="$DATA_DIR/conversation_data.csv"
ANALYSIS_SCRIPT="$SCRIPT_DIR/analyze-user-conversion.py"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}User Conversion Analysis${NC}"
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
    echo "  source .env"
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

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}✗ python3 not found${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Python installed${NC}"

# Check if pandas is installed
if ! python3 -c "import pandas" 2>/dev/null; then
    echo -e "${YELLOW}⚠ pandas not installed${NC}"
    echo "Installing pandas..."
    pip3 install pandas numpy
fi
echo -e "${GREEN}✓ pandas installed${NC}"

echo ""

# Create data directory
echo -e "${YELLOW}Setting up data directory...${NC}"
mkdir -p "$DATA_DIR"
echo -e "${GREEN}✓ Data directory ready${NC}"
echo ""

# Check if data already exists
if [ -f "$OUTPUT_CSV" ] && [ -s "$OUTPUT_CSV" ] && [ "$FORCE_EXPORT" = false ]; then
    RECORD_COUNT=$(wc -l < "$OUTPUT_CSV" | tr -d ' ')
    RECORD_COUNT=$((RECORD_COUNT - 1))  # Subtract header row
    
    echo -e "${BLUE}ℹ️  Found existing data file${NC}"
    echo -e "  📁 File: $OUTPUT_CSV"
    echo -e "  📊 Records: $RECORD_COUNT"
    echo -e "  💡 Use --force-export to re-export from database"
    echo ""
    echo -e "${GREEN}✓ Using existing data${NC}"
    echo ""
elif [ -f "$OUTPUT_CSV" ] && [ -s "$OUTPUT_CSV" ] && [ "$FORCE_EXPORT" = true ]; then
    echo -e "${YELLOW}Force re-exporting data from database...${NC}"
    echo -e "${BLUE}This may take a few moments...${NC}"
    echo ""
    
    # Extract and export
    MAIN_QUERY=$(sed -n '15,123p' "$SQL_FILE" | sed 's/\r$//' | sed 's/;$//')
    
    if [ -z "$MAIN_QUERY" ]; then
        echo -e "${RED}✗ Could not extract query from SQL file${NC}"
        exit 1
    fi
    
    psql "$DATABASE_URL" -c "COPY (
$MAIN_QUERY
) TO STDOUT WITH CSV HEADER" > "$OUTPUT_CSV"
    
    if [ ! -f "$OUTPUT_CSV" ] || [ ! -s "$OUTPUT_CSV" ]; then
        echo -e "${RED}✗ Failed to export data${NC}"
        exit 1
    fi
    
    RECORD_COUNT=$(wc -l < "$OUTPUT_CSV" | tr -d ' ')
    RECORD_COUNT=$((RECORD_COUNT - 1))
    
    echo -e "${GREEN}✓ Data extracted successfully${NC}"
    echo -e "  📁 File: $OUTPUT_CSV"
    echo -e "  📊 Records: $RECORD_COUNT"
    echo ""
else
    # No existing data, extract from database
    echo -e "${YELLOW}Extracting data from database...${NC}"
    echo -e "${BLUE}This may take a few moments...${NC}"
    echo ""
    
    # Extract the main query (lines 15-123 in the SQL file - the first complete query)
    # This avoids the commented supplementary queries later in the file
    # Remove the semicolon (handle both Unix and Windows line endings)
    MAIN_QUERY=$(sed -n '15,123p' "$SQL_FILE" | sed 's/\r$//' | sed 's/;$//')
    
    if [ -z "$MAIN_QUERY" ]; then
        echo -e "${RED}✗ Could not extract query from SQL file${NC}"
        exit 1
    fi
    
    # Run the query and export to CSV (query already has ORDER BY)
    psql "$DATABASE_URL" -c "COPY (
$MAIN_QUERY
) TO STDOUT WITH CSV HEADER" > "$OUTPUT_CSV"
    
    # Check if export was successful
    if [ ! -f "$OUTPUT_CSV" ] || [ ! -s "$OUTPUT_CSV" ]; then
        echo -e "${RED}✗ Failed to export data${NC}"
        exit 1
    fi
    
    # Count records
    RECORD_COUNT=$(wc -l < "$OUTPUT_CSV" | tr -d ' ')
    RECORD_COUNT=$((RECORD_COUNT - 1))  # Subtract header row
    
    echo -e "${GREEN}✓ Data extracted successfully${NC}"
    echo -e "  📁 File: $OUTPUT_CSV"
    echo -e "  📊 Records: $RECORD_COUNT"
    echo ""
fi

# Run analysis
echo -e "${YELLOW}Running automated analysis...${NC}"
echo ""

python3 "$ANALYSIS_SCRIPT" "$OUTPUT_CSV"

# Check if analysis was successful
if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}========================================${NC}"
    echo -e "${GREEN}✓ Analysis Complete!${NC}"
    echo -e "${GREEN}========================================${NC}"
    echo ""
    echo -e "📁 Files created:"
    echo -e "   - $OUTPUT_CSV"
    echo -e "   - $PROJECT_ROOT/analysis_results.json"
    echo ""
    echo -e "📖 Next steps:"
    echo -e "   1. Review the prioritized action items above"
    echo -e "   2. Check analysis_results.json for detailed metrics"
    echo -e "   3. See docs/User-Conversion-Analysis-Guide.md for deeper analysis"
    echo -e "   4. Create tickets for critical bugs and high-priority features"
    echo ""
else
    echo -e "${RED}✗ Analysis failed${NC}"
    exit 1
fi
