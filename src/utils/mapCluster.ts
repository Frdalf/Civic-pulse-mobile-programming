import type { Coordinate, Report } from '@/types';

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface SingleMarkerItem {
  type: 'report';
  id: string;
  report: Report;
}

export interface ClusterMarkerItem {
  type: 'cluster';
  id: string;
  coordinate: Coordinate;
  count: number;
  reports: Report[];
}

export type MapMarkerItem = SingleMarkerItem | ClusterMarkerItem;

export interface ClusterOptions {
  /** Batas maksimum marker/cluster yang dirender bersamaan agar tetap 60 FPS. */
  maxMarkers?: number;
  /** Pembagi viewport untuk menentukan radius pengelompokan cluster. */
  gridDivisions?: number;
  /** Batas latitudeDelta di bawah mana marker ditampilkan satuan (tidak digabung). */
  clusterZoomThreshold?: number;
  /** Margin viewport agar marker di tepi tidak mendadak muncul/hilang saat geser peta. */
  paddingRatio?: number;
}

export interface ClusterResult {
  items: MapMarkerItem[];
  totalInViewport: number;
  isCapped: boolean;
}

export const MAX_VISIBLE_MARKERS = 50;
export const CLUSTER_ZOOM_THRESHOLD = 0.015;
export const GRID_DIVISIONS = 6;
export const VIEWPORT_PADDING_RATIO = 0.25;

/**
 * Memeriksa apakah koordinat berada di dalam batas viewport peta (dengan margin opsional).
 */
export function isInRegion(
  coord: Coordinate,
  region: MapRegion,
  paddingRatio = VIEWPORT_PADDING_RATIO,
): boolean {
  const halfLat = (region.latitudeDelta / 2) * (1 + paddingRatio);
  const halfLng = (region.longitudeDelta / 2) * (1 + paddingRatio);

  return (
    Math.abs(coord.latitude - region.latitude) <= halfLat &&
    Math.abs(coord.longitude - region.longitude) <= halfLng
  );
}

/** Jarak kuadrat sederhana untuk pengurutan kedekatan ke pusat viewport (cepat, tanpa trigonometri). */
function squaredDist(a: Coordinate, b: Coordinate): number {
  const dLat = a.latitude - b.latitude;
  const dLng = a.longitude - b.longitude;
  return dLat * dLat + dLng * dLng;
}

/**
 * Fungsi murni untuk menyaring viewport, melakukan clustering spasial berbasis radius viewport,
 * dan membatasi jumlah marker yang dirender di peta (Orang 2 — Minggu 4 / 60 FPS Mandate).
 */
export function clusterReports(
  reports: readonly Report[],
  region: MapRegion,
  options: ClusterOptions = {},
): ClusterResult {
  const maxMarkers = options.maxMarkers ?? MAX_VISIBLE_MARKERS;
  const gridDivisions = options.gridDivisions ?? GRID_DIVISIONS;
  const clusterZoomThreshold = options.clusterZoomThreshold ?? CLUSTER_ZOOM_THRESHOLD;
  const paddingRatio = options.paddingRatio ?? VIEWPORT_PADDING_RATIO;

  if (reports.length === 0) {
    return { items: [], totalInViewport: 0, isCapped: false };
  }

  const center: Coordinate = { latitude: region.latitude, longitude: region.longitude };
  const visible = reports.filter((r) => isInRegion(r.location, region, paddingRatio));
  const totalInViewport = visible.length;

  if (totalInViewport === 0) {
    return { items: [], totalInViewport: 0, isCapped: false };
  }

  // Zoom dekat: tampilkan marker individual, prioritaskan yang paling dekat ke pusat layar.
  if (region.latitudeDelta <= clusterZoomThreshold) {
    const sorted =
      visible.length > maxMarkers
        ? [...visible].sort(
            (a, b) => squaredDist(a.location, center) - squaredDist(b.location, center),
          )
        : visible;
    const isCapped = sorted.length > maxMarkers;
    const items: MapMarkerItem[] = sorted.slice(0, maxMarkers).map((report) => ({
      type: 'report',
      id: report.id,
      report,
    }));
    return { items, totalInViewport, isCapped };
  }

  // Zoom jauh: gabungkan laporan yang berdekatan dalam radius proporsional viewport
  // (tanpa masalah pemecahan batas grid statis).
  const latRadius = Math.max(region.latitudeDelta / gridDivisions, 0.0001);
  const lngRadius = Math.max(region.longitudeDelta / gridDivisions, 0.0001);

  interface Bucket {
    sumLat: number;
    sumLng: number;
    anchor: Coordinate;
    reports: Report[];
  }

  const buckets: Bucket[] = [];

  for (const report of visible) {
    let matched: Bucket | undefined;
    for (const bucket of buckets) {
      if (
        Math.abs(report.location.latitude - bucket.anchor.latitude) <= latRadius &&
        Math.abs(report.location.longitude - bucket.anchor.longitude) <= lngRadius
      ) {
        matched = bucket;
        break;
      }
    }

    if (matched) {
      matched.reports.push(report);
      matched.sumLat += report.location.latitude;
      matched.sumLng += report.location.longitude;
    } else {
      buckets.push({
        sumLat: report.location.latitude,
        sumLng: report.location.longitude,
        anchor: report.location,
        reports: [report],
      });
    }
  }

  const allItems: MapMarkerItem[] = [];
  for (const bucket of buckets) {
    const first = bucket.reports[0];
    if (!first) continue;

    if (bucket.reports.length === 1) {
      allItems.push({ type: 'report', id: first.id, report: first });
    } else {
      allItems.push({
        type: 'cluster',
        id: `cluster_${first.id}_${bucket.reports.length}`,
        coordinate: {
          latitude: bucket.sumLat / bucket.reports.length,
          longitude: bucket.sumLng / bucket.reports.length,
        },
        count: bucket.reports.length,
        reports: bucket.reports,
      });
    }
  }

  const isCapped = allItems.length > maxMarkers;
  const items = isCapped
    ? allItems
        .sort((a, b) => {
          const coordA = a.type === 'cluster' ? a.coordinate : a.report.location;
          const coordB = b.type === 'cluster' ? b.coordinate : b.report.location;
          return squaredDist(coordA, center) - squaredDist(coordB, center);
        })
        .slice(0, maxMarkers)
    : allItems;

  return { items, totalInViewport, isCapped };
}
