// Binary assets bundled by Metro resolve to an asset module id.
declare module '*.pmtiles' {
  const asset: number;
  export default asset;
}
