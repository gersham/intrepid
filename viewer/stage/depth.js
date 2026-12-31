import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three';

// Grouping triangles by material helps the draw count, but can
// shade many hidden rooms before reaching the front wall. Write just the
// largest opaque faces to depth first, in one cheap draw per visible section.
// Keep the original quantization transform to match the main pass exactly.
export function makeDepthPass(scene) {
  const batches = new Map();
  const material = new MeshBasicMaterial({
    colorWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4,
  });
  function collect(section, mesh) {
    let batch = batches.get(section);
    if (!batch) {
      batch = { vertices: [], matrix: mesh.matrixWorld.clone(), mesh };
      batches.set(section, batch);
    }
    // A section can contain multiple quantization transforms after a re-export.
    // Only matching static triangles are candidates for this optimization.
    if (!mesh.matrixWorld.equals(batch.matrix)) return;
    const { index, attributes: { position } } = mesh.geometry;
    return i => {
      for (let j = i; j < i + 3; ++j) {
        const k = index ? index.getX(j) : j;
        batch.vertices.push(position.getX(k), position.getY(k), position.getZ(k));
      }
    };
  }
  function commit() {
    for (const [section, batch] of batches) {
      if (!batch.vertices.length) { batches.delete(section); continue; }
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new Float32BufferAttribute(batch.vertices, 3));
      batch.vertices = null;
      const proxy = new Mesh(geometry, material);
      proxy.matrixAutoUpdate = false;
      proxy.matrix.copy(batch.matrix);
      proxy.matrixWorldNeedsUpdate = true;
      proxy.renderOrder = -100;
      proxy.name = 'Early depth / ' + section.name;
      proxy.visible = false;
      batch.proxy = proxy;
      scene.add(proxy);
    }
  }
  return {
    collect, commit,
    update(walk) {
      for (const [section, { mesh, proxy }] of batches) {
        proxy.visible = walk && section.visible;
        if (!proxy.visible) continue;
        // The pressure leaves and the fore car move as complete sections.
        // Use this frame's transform, including the quantized child matrix.
        mesh.updateWorldMatrix(true, false);
        if (!mesh.matrixWorld.equals(proxy.matrix)) {
          proxy.matrix.copy(mesh.matrixWorld);
          proxy.matrixWorldNeedsUpdate = true;
        }
      }
    },
    dispose() {
      for (const { proxy } of batches.values()) {
        if (!proxy) continue;
        scene.remove(proxy);
        proxy.geometry.dispose();
      }
      batches.clear();
      material.dispose();
    },
  };
}
