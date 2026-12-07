import React, { memo, useCallback, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { colors } from '@/constants/colors';
import type { ClusterMarkerItem } from '@/utils/mapCluster';

export interface ClusterMarkerProps {
  cluster: ClusterMarkerItem;
  onPress: (cluster: ClusterMarkerItem) => void;
}

/**
 * Komponen Marker Cluster untuk peta (Orang 2 — Minggu 4).
 * Dioptimalkan dengan React.memo dan tracksViewChanges={false} agar tetap 60 FPS.
 */
function ClusterMarkerComponent({ cluster, onPress }: ClusterMarkerProps) {
  const coordinate = useMemo(
    () => ({
      latitude: cluster.coordinate.latitude,
      longitude: cluster.coordinate.longitude,
    }),
    [cluster.coordinate.latitude, cluster.coordinate.longitude],
  );

  const handlePress = useCallback(() => {
    onPress(cluster);
  }, [cluster, onPress]);

  const countLabel = cluster.count > 99 ? '99+' : String(cluster.count);

  return (
    <Marker
      coordinate={coordinate}
      onPress={handlePress}
      tracksViewChanges={false}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View
        style={styles.outerRing}
        accessibilityLabel={`Cluster ${cluster.count} laporan, ketuk untuk memperbesar`}
      >
        <View style={styles.innerCircle}>
          <Text style={styles.countText}>{countLabel}</Text>
        </View>
      </View>
    </Marker>
  );
}

function areClusterPropsEqual(prev: ClusterMarkerProps, next: ClusterMarkerProps): boolean {
  return (
    prev.cluster.id === next.cluster.id &&
    prev.cluster.count === next.cluster.count &&
    prev.cluster.coordinate.latitude === next.cluster.coordinate.latitude &&
    prev.cluster.coordinate.longitude === next.cluster.coordinate.longitude &&
    prev.onPress === next.onPress
  );
}

export const ClusterMarker = memo(ClusterMarkerComponent, areClusterPropsEqual);

const styles = StyleSheet.create({
  outerRing: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(11, 110, 79, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  countText: {
    color: colors.primaryText,
    fontSize: 12,
    fontWeight: '800',
  },
});
