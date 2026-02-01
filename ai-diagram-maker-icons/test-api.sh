#!/bin/bash

# API Endpoint Testing Script
# Tests all Icon Search Tool API endpoints

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
BASE_URL="${BASE_URL:-http://localhost:3000}"
API_KEY="${API_KEY:-dev-test-key-12345}"

echo "=========================================="
echo "Icon Search Tool - API Testing"
echo "=========================================="
echo "Base URL: $BASE_URL"
echo "API Key: ${API_KEY:0:10}..."
echo ""

# Test counter
TESTS_PASSED=0
TESTS_FAILED=0

# Helper function to test endpoint
test_endpoint() {
  local name="$1"
  local method="$2"
  local endpoint="$3"
  local data="$4"
  local expected_status="$5"
  local auth_required="${6:-true}"
  
  echo -n "Testing: $name... "
  
  if [ "$method" = "POST" ]; then
    if [ "$auth_required" = "true" ]; then
      response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL$endpoint" \
        -H "x-api-key: $API_KEY" \
        -H "Content-Type: application/json" \
        -d "$data")
    else
      response=$(curl -s -w "\n%{http_code}" -X POST "$BASE_URL$endpoint" \
        -H "Content-Type: application/json" \
        -d "$data")
    fi
  else
    if [ "$auth_required" = "true" ]; then
      response=$(curl -s -w "\n%{http_code}" "$BASE_URL$endpoint" \
        -H "x-api-key: $API_KEY")
    else
      response=$(curl -s -w "\n%{http_code}" "$BASE_URL$endpoint")
    fi
  fi
  
  http_code=$(echo "$response" | tail -n1)
  body=$(echo "$response" | sed '$d')
  
  if [ "$http_code" = "$expected_status" ]; then
    echo -e "${GREEN}✓ PASS${NC} (HTTP $http_code)"
    TESTS_PASSED=$((TESTS_PASSED + 1))
    if [ ! -z "$body" ]; then
      echo "  Response: ${body:0:100}..."
    fi
  else
    echo -e "${RED}✗ FAIL${NC} (Expected HTTP $expected_status, got $http_code)"
    TESTS_FAILED=$((TESTS_FAILED + 1))
    echo "  Response: $body"
  fi
  echo ""
}

echo "=========================================="
echo "1. Health Check Tests (No Auth)"
echo "=========================================="
test_endpoint "Health Check" "GET" "/api/health" "" "200" "false"

echo "=========================================="
echo "2. Authentication Tests"
echo "=========================================="
test_endpoint "Search without API key" "POST" "/api/icons/search" '{"query":"database"}' "401" "false"
test_endpoint "Search with valid API key" "POST" "/api/icons/search" '{"query":"postgresql"}' "200" "true"

echo "=========================================="
echo "3. Search Endpoint Tests"
echo "=========================================="
test_endpoint "Search: Basic query" "POST" "/api/icons/search" '{"query":"postgresql","limit":5}' "200" "true"
test_endpoint "Search: Empty query (should fail)" "POST" "/api/icons/search" '{"query":"","limit":5}' "400" "true"
test_endpoint "Search: With category filter" "POST" "/api/icons/search" '{"query":"database","category":"other","limit":5}' "200" "true"
test_endpoint "Search: Invalid limit" "POST" "/api/icons/search" '{"query":"test","limit":200}' "400" "true"
test_endpoint "Search: Invalid JSON" "POST" "/api/icons/search" '{invalid json}' "400" "true"

echo "=========================================="
echo "4. Icon Retrieval Tests"
echo "=========================================="
test_endpoint "Get icon by ID: Valid" "GET" "/api/icons/terrastruct-postgresql-c26c23" "" "200" "true"
test_endpoint "Get icon by ID: Not found" "GET" "/api/icons/nonexistent-icon-id" "" "404" "true"
test_endpoint "Get icon by ID: No auth" "GET" "/api/icons/terrastruct-postgresql-c26c23" "" "401" "false"

echo "=========================================="
echo "5. Categories Endpoint Tests"
echo "=========================================="
test_endpoint "List categories" "GET" "/api/categories" "" "200" "true"
test_endpoint "List categories: No auth" "GET" "/api/categories" "" "401" "false"

echo "=========================================="
echo "Test Summary"
echo "=========================================="
TOTAL_TESTS=$((TESTS_PASSED + TESTS_FAILED))
echo "Total tests: $TOTAL_TESTS"
echo -e "Passed: ${GREEN}$TESTS_PASSED${NC}"
echo -e "Failed: ${RED}$TESTS_FAILED${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
  echo -e "${GREEN}All tests passed! ✓${NC}"
  exit 0
else
  echo -e "${RED}Some tests failed! ✗${NC}"
  exit 1
fi
