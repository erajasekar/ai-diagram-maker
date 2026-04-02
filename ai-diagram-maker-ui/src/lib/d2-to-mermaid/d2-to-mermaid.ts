import { getDiagramType } from '@/lib/d2-parser/diagram-type-detector';
import type { D2ToMermaidResult } from './internal/types';
import { buildMermaidIrGraphFromD2 } from './internal/graph/build-mermaid-ir-graph';
import { codegenMermaidFlowchart } from './internal/codegen/flowchart';
import { codegenMermaidClassDiagram, shouldUseClassDiagramOutput } from './internal/codegen/class-diagram';
import { codegenMermaidErd, shouldUseErDiagramOutput } from './internal/codegen/erd';
import { codegenMermaidSequenceDiagram } from './internal/codegen/sequence';

export function d2ToMermaid(d2Code: string): D2ToMermaidResult {
  const source = d2Code ?? '';
  if (!source.trim()) return { mermaid: '', warnings: ['Empty D2 input.'] };

  if (getDiagramType(source) === 'sequence') {
    return codegenMermaidSequenceDiagram(source);
  }

  const graph = buildMermaidIrGraphFromD2(source);

  if (shouldUseErDiagramOutput(source, graph.sqlTableRootFullIds, graph.edges)) {
    return codegenMermaidErd(source, graph, graph.sqlTableRootFullIds);
  }

  if (shouldUseClassDiagramOutput(source, graph.classRootFullIds)) {
    return codegenMermaidClassDiagram(source, graph, graph.classRootFullIds);
  }

  return codegenMermaidFlowchart(graph);
}

