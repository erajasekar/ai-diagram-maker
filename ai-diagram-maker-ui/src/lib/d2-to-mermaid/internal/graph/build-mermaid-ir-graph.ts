import { parseD2Direction } from '@/lib/d2-direction-utils';
import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import { extractTitleFromD2Code } from '@/lib/d2-parser';
import type { IRContainer, IREdge, IRNode, MermaidFlowDirection } from '../types';
import { mapToMermaidDirection } from '../utils/direction-utils';
import { extractErdTitleComment } from '../utils/title-utils';
import { buildNodeTree } from './build-node-tree';
import { buildScopeForLine } from './build-container-scope';
import { scanD2EdgesScoped } from './edge-scan';
import { buildFlowchartIr } from './build-flowchart-ir';

export interface MermaidIrGraph {
  direction: MermaidFlowDirection;
  title: string | null;
  nodes: IRNode[];
  containers: IRContainer[];
  edges: IREdge[];
  sqlTableRootFullIds: string[];
  classRootFullIds: string[];
  topLevelDiagramIds: string[];
  warnings: string[];
}

/**
 * Builds a Mermaid-focused intermediate representation (IR) from D2 text.
 *
 * This is intentionally NOT a general D2 parser. It reuses the app's D2 parsing utilities
 * (`src/lib/d2-parser/*`) and adds Mermaid-specific concerns:
 * - container scoping to resolve relative edge endpoints
 * - mapping full D2 ids to readable Mermaid ids
 * - placeholder nodes for edge endpoints not present in the node tree
 */
export function buildMermaidIrGraphFromD2(d2Code: string): MermaidIrGraph {
  const warnings: string[] = [];

  const diagramType = getDiagramType(d2Code);
  const direction = mapToMermaidDirection(parseD2Direction(d2Code));
  const title = extractErdTitleComment(d2Code) ?? extractTitleFromD2Code(d2Code);
  const lines = d2Code.split('\n');

  const {
    nodeTree,
    containersFull,
    childrenOfFull,
    sqlTableRootFullIds,
    classRootFullIds,
    topLevelDiagramIds,
    iconTemplateCandidateFullIds,
  } =
    buildNodeTree(d2Code, diagramType, lines);

  const knownFullIds = new Set<string>([...nodeTree.keys()]);
  const scopeForLine = buildScopeForLine(lines, containersFull, nodeTree);

  const { edges: scannedEdges, warnings: edgeWarnings } = scanD2EdgesScoped(d2Code, diagramType, {
    knownFullIds,
    scopeForLine,
  });
  warnings.push(...edgeWarnings);

  const { nodes: rawNodes, containers, edges } = buildFlowchartIr({
    nodeTree,
    containersFull,
    childrenOfFull,
    scannedEdges,
    sqlTableRootFullIds,
    warnings,
  });

  // Omit icon-only "template" blocks from Mermaid output.
  // These often appear as top-level D2 declarations like:
  //   alb: { icon: "..." }
  // while the real node lives under a scoped id like `aws.vpc.alb`.
  // Keeping them creates disconnected extra nodes in Mermaid.
  const edgeUsedFullIds = new Set<string>();
  for (const e of scannedEdges) {
    edgeUsedFullIds.add(e.fromFull);
    edgeUsedFullIds.add(e.toFull);
  }

  const dropTemplateFullIds = new Set(
    iconTemplateCandidateFullIds.filter((fullId) => !edgeUsedFullIds.has(fullId)),
  );

  const nodes = rawNodes.filter((n) => !dropTemplateFullIds.has(n.fullId));
  const filteredTopLevelDiagramIds = topLevelDiagramIds.filter((id) => !dropTemplateFullIds.has(id));

  return {
    direction,
    title,
    nodes,
    containers,
    edges,
    sqlTableRootFullIds,
    classRootFullIds,
    topLevelDiagramIds: filteredTopLevelDiagramIds,
    warnings,
  };
}
