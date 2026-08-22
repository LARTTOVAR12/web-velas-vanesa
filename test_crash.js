import fs from 'fs';

// Let's just mock what the array could look like based on Firestore
const mockPedidos = [
  { id: '1', fecha: { seconds: 1700000000, nanoseconds: 0 } }, // simulated JSON parsed Timestamp
  { id: '2', fecha: "2023-10-10T00:00:00Z" }, // string date
  { id: '3', fecha: null },
  { id: '4', fecha: { toDate: () => new Date() } } // real Firestore Timestamp mock
];

try {
  mockPedidos.sort((a, b) => {
    const timeA = a.fecha ? (a.fecha.seconds ? a.fecha.seconds * 1000 : new Date(a.fecha).getTime() || 0) : 0;
    const timeB = b.fecha ? (b.fecha.seconds ? b.fecha.seconds * 1000 : new Date(b.fecha).getTime() || 0) : 0;
    return timeB - timeA;
  });
  console.log("Sort successful:", mockPedidos.map(p => p.id));
} catch (e) {
  console.error("Sort failed:", e);
}

try {
  mockPedidos.forEach(pedido => {
    const result = pedido.fecha ? new Date(pedido.fecha.toDate ? pedido.fecha.toDate() : pedido.fecha).toLocaleDateString() : '-';
    console.log("Rendered date for", pedido.id, ":", result);
  });
} catch (e) {
  console.error("Render failed:", e);
}
