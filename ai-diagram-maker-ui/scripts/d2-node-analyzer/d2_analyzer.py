"""
D2 Node Analyzer Core
Handles parsing and analysis of D2 diagram code
"""

import re
from collections import Counter, defaultdict
from typing import Dict, List
from datetime import datetime


class D2NodeAnalyzer:
    """Analyzes D2 diagram code to extract and count node labels with fields"""
    
    def __init__(self):
        # Patterns to match D2 structures
        self.node_pattern = r'^([A-Za-z][A-Za-z0-9_]*)\s*:\s*(?:([^{]+?)\s*)?\{'
        self.connection_pattern = r'([A-Za-z][A-Za-z0-9_.]*)\s*(?:->|-->|<-|<--|<->|--)\s*([A-Za-z][A-Za-z0-9_.]*)' 
        
        # Keywords to exclude (not actual nodes)
        self.excluded_keywords = {
            'title', 'label', 'shape', 'style', 'fill', 'near', 'md',
            'top', 'center', 'bottom', 'left', 'right', 'top-center',
            'bottom-center', 'left-center', 'right-center', 'direction',
            'stroke', 'stroke-width', 'stroke-dash', 'constraint', 'font-size'
        }
        
        # Track state
        self.node_map = {}
        self.label_counts = Counter()
        self.reference_counts = Counter()
        self.diagram_title = None
        self.node_fields = defaultdict(list)
        self.current_node = None
        self.brace_depth = 0
    
    def parse_d2_code(self, d2_code: str) -> dict:
        """
        Parse D2 code and extract node labels with their fields
        
        Args:
            d2_code: String containing D2 diagram code
            
        Returns:
            Dictionary with label_counts, reference_counts, and node_fields
        """
        # Reset for each diagram
        self.node_map = {}
        self.label_counts = Counter()
        self.reference_counts = Counter()
        self.diagram_title = None
        self.node_fields = defaultdict(list)
        self.current_node = None
        self.brace_depth = 0
        
        lines = d2_code.split('\n')
        in_multiline_label = False
        in_title_block = False
        
        for line_num, line in enumerate(lines):
            stripped = line.strip()
            
            # Handle multiline labels (|md ... |)
            if '|md' in stripped:
                in_multiline_label = True
                if 'title' in ''.join(lines[max(0, line_num-5):line_num]):
                    in_title_block = True
                continue
            
            if stripped == '|' and in_multiline_label:
                in_multiline_label = False
                in_title_block = False
                continue
            
            if in_multiline_label:
                if in_title_block and stripped and not stripped.startswith('*'):
                    title_text = stripped.lstrip('#').strip()
                    if title_text and not self.diagram_title:
                        self.diagram_title = title_text
                continue
            
            # Skip empty lines, comments
            if not stripped or stripped.startswith('#'):
                continue
            
            # Skip pure style/config lines
            if any(stripped.startswith(k) for k in ['style.', 'stroke', 'near:', 'direction:']):
                continue
            
            # Check for node definitions
            if '{' in stripped and '}' not in stripped:
                node_match = re.match(self.node_pattern, stripped)
                if node_match:
                    identifier = node_match.group(1).strip()
                    label = node_match.group(2).strip() if node_match.group(2) else identifier
                    
                    if identifier not in self.excluded_keywords:
                        self.node_map[identifier] = label
                        self.label_counts[label] += 1
                        self.current_node = identifier
                        self.brace_depth += 1
                    continue
            
            # Track closing braces
            if '}' in stripped:
                close_count = stripped.count('}')
                self.brace_depth -= close_count
                if self.brace_depth == 0:
                    self.current_node = None
            
            # Extract fields inside nodes
            if self.current_node and ':' in stripped and '->' not in stripped and '--' not in stripped and '<-' not in stripped:
                open_braces = stripped.count('{')
                close_braces = stripped.count('}')
                
                if open_braces > close_braces:
                    continue
                    
                parts = stripped.split(':', 1)
                field_name = parts[0].strip()
                
                if (field_name and
                    field_name not in self.excluded_keywords and
                    not field_name.startswith('style') and
                    not field_name.startswith('stroke') and
                    not field_name.startswith('(') and
                    not field_name.startswith('*') and
                    field_name not in ['near', 'direction']):
                    if field_name not in self.node_fields[self.current_node]:
                        self.node_fields[self.current_node].append(field_name)
                continue
            
            # Check for connections
            conn_matches = re.findall(self.connection_pattern, stripped)
            if conn_matches:
                for source, target in conn_matches:
                    source_id = source.split('.')[-1]
                    target_id = target.split('.')[-1]
                    
                    # For implicit nodes (sequence diagram participants)
                    if source_id not in self.excluded_keywords and source_id not in self.node_map:
                        self.node_map[source_id] = source_id
                        self.label_counts[source_id] += 1
                    
                    if target_id not in self.excluded_keywords and target_id not in self.node_map:
                        self.node_map[target_id] = target_id
                        self.label_counts[target_id] += 1
                    
                    source_label = self.node_map.get(source_id, source_id)
                    target_label = self.node_map.get(target_id, target_id)
                    
                    if source_id not in self.excluded_keywords:
                        self.reference_counts[source_label] += 1
                    if target_id not in self.excluded_keywords:
                        self.reference_counts[target_label] += 1
        
        return {
            'label_counts': dict(self.label_counts),
            'reference_counts': dict(self.reference_counts),
            'node_map': dict(self.node_map),
            'node_fields': dict(self.node_fields),
            'diagram_title': self.diagram_title or "Untitled Diagram"
        }
    
    def analyze_multiple_diagrams(self, d2_codes: List[str]) -> List[Dict]:
        """Analyze multiple D2 diagrams"""
        results = []
        
        for idx, d2_code in enumerate(d2_codes, 1):
            parse_result = self.parse_d2_code(d2_code)
            
            results.append({
                'diagram_number': idx,
                'diagram_title': parse_result['diagram_title'],
                'total_unique_nodes': len(parse_result['label_counts']),
                'total_references': sum(parse_result['reference_counts'].values()),
                'label_counts': parse_result['label_counts'],
                'reference_counts': parse_result['reference_counts'],
                'node_map': parse_result['node_map'],
                'node_fields': parse_result['node_fields']
            })
        
        return results
    
    def format_results(self, results: List[Dict]) -> str:
        """Format analysis results as a readable string"""
        output = []
        output.append("=" * 80)
        output.append("D2 NODE ANALYSIS REPORT")
        output.append(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        output.append("=" * 80)
        output.append("")
        
        for result in results:
            output.append(f"\n{'=' * 80}")
            output.append(f"DIAGRAM #{result['diagram_number']}: {result['diagram_title']}")
            output.append(f"{'=' * 80}")
            output.append(f"Total Unique Node Labels: {result['total_unique_nodes']}")
            output.append(f"Total Connection References: {result['total_references']}")
            output.append("")
            
            # Node Labels
            output.append("Node Labels - Unique Count:")
            output.append("-" * 40)
            for label in sorted(result['label_counts'].keys()):
                output.append(f"  {label:<40} : {result['label_counts'][label]}")
            output.append("")
            
            # Node Fields
            if result['node_fields']:
                has_fields = any(fields for fields in result['node_fields'].values())
                if has_fields:
                    output.append("Node Fields - Inner Structure:")
                    output.append("-" * 40)
                    for node_id in sorted(result['node_fields'].keys()):
                        fields = result['node_fields'][node_id]
                        if fields:
                            node_label = result['node_map'].get(node_id, node_id)
                            output.append(f"  {node_label}:")
                            for field in fields:
                                output.append(f"    - {field}")
                            output.append("")
            
            # Reference Counts
            if result['reference_counts']:
                output.append("Connection References - Usage Count:")
                output.append("-" * 40)
                sorted_refs = sorted(result['reference_counts'].items(), 
                                   key=lambda x: (-x[1], x[0]))
                for label, count in sorted_refs:
                    output.append(f"  {label:<40} : {count}")
                output.append("")
        
        # Summary
        output.append("\n" + "=" * 80)
        output.append("SUMMARY")
        output.append("=" * 80)
        output.append(f"Total Diagrams Analyzed: {len(results)}")
        
        all_labels = Counter()
        all_references = Counter()
        for result in results:
            all_labels.update(result['label_counts'])
            all_references.update(result['reference_counts'])
        
        output.append(f"Total Unique Node Labels Across All Diagrams: {len(all_labels)}")
        output.append("")
        output.append("All Node Labels:")
        output.append("-" * 40)
        
        for label in sorted(all_labels.keys()):
            output.append(f"  {label:<40} : {all_labels[label]}")
        
        if all_references:
            output.append("")
            output.append("Most Referenced in Connections:")
            output.append("-" * 40)
            for label, count in all_references.most_common(10):
                output.append(f"  {label:<40} : {count}")
        
        output.append("")
        output.append("=" * 80)
        
        return "\n".join(output)
