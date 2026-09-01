import dagre from '@dagrejs/dagre';
import type { Edge, Node } from '@xyflow/react';

/** Calcule une disposition hiérarchique haut→bas pour un ensemble de nœuds/arêtes React Flow. */
export function calculerDisposition<T extends Record<string, unknown>>(
  nodes: Node<T>[],
  edges: Edge[],
  largeurParDefaut = 200,
  hauteurParDefaut = 64
): Node<T>[] {
  const graphe = new dagre.graphlib.Graph();
  graphe.setDefaultEdgeLabel(() => ({}));
  graphe.setGraph({ rankdir: 'TB', nodesep: 32, ranksep: 70 });

  nodes.forEach((n) => {
    graphe.setNode(n.id, {
      width: (n.width as number) ?? largeurParDefaut,
      height: (n.height as number) ?? hauteurParDefaut,
    });
  });
  edges.forEach((e) => graphe.setEdge(e.source, e.target));

  dagre.layout(graphe);

  return nodes.map((n) => {
    const pos = graphe.node(n.id);
    const largeur = (n.width as number) ?? largeurParDefaut;
    const hauteur = (n.height as number) ?? hauteurParDefaut;
    return { ...n, position: { x: pos.x - largeur / 2, y: pos.y - hauteur / 2 } };
  });
}
