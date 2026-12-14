import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface IconProps {
  color: string;
  size?: number;
}

/**
 * 1. Home / Dashboard Icon
 */
export const HomeNavIcon: React.FC<IconProps> = ({ color, size = 22 }) => {
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={[
          styles.homeRoof,
          {
            borderLeftWidth: size * 0.44,
            borderRightWidth: size * 0.44,
            borderBottomWidth: size * 0.36,
            borderBottomColor: color,
          },
        ]}
      />
      <View
        style={[
          styles.homeBody,
          {
            width: size * 0.64,
            height: size * 0.44,
            backgroundColor: color,
          },
        ]}
      >
        <View
          style={[
            styles.homeDoor,
            {
              width: size * 0.22,
              height: size * 0.26,
            },
          ]}
        />
      </View>
    </View>
  );
};

/**
 * 2. Billing / +Bill Icon
 */
export const BillingNavIcon: React.FC<IconProps> = ({ color, size = 22 }) => {
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={[
          styles.billingSheet,
          {
            width: size * 0.62,
            height: size * 0.78,
            borderColor: color,
          },
        ]}
      >
        <View style={[styles.billingLine1, { backgroundColor: color }]} />
        <View style={[styles.billingLine2, { backgroundColor: color }]} />
        <View style={[styles.billingLine3, { backgroundColor: color }]} />
      </View>
      <View
        style={[
          styles.billingBadge,
          {
            width: size * 0.38,
            height: size * 0.38,
            backgroundColor: color,
          },
        ]}
      >
        <Text style={styles.billingPlusText}>+</Text>
      </View>
    </View>
  );
};

/**
 * 3. Products / Items Icon
 */
export const ProductsNavIcon: React.FC<IconProps> = ({ color, size = 22 }) => {
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={[
          styles.bagHandle,
          {
            width: size * 0.34,
            height: size * 0.24,
            borderTopLeftRadius: size * 0.17,
            borderTopRightRadius: size * 0.17,
            borderColor: color,
          },
        ]}
      />
      <View
        style={[
          styles.bagBody,
          {
            width: size * 0.68,
            height: size * 0.56,
            borderColor: color,
          },
        ]}
      >
        <View
          style={[
            styles.bagDetail,
            {
              width: size * 0.24,
              backgroundColor: color,
            },
          ]}
        />
      </View>
    </View>
  );
};

/**
 * 4. Bulk Order / Bulk Icon
 */
export const BulkOrderNavIcon: React.FC<IconProps> = ({ color, size = 22 }) => {
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={[
          styles.bulkBackBox,
          {
            width: size * 0.48,
            height: size * 0.36,
            borderColor: color,
          },
        ]}
      />
      <View
        style={[
          styles.bulkFrontBox,
          {
            width: size * 0.64,
            height: size * 0.54,
            borderColor: color,
          },
        ]}
      >
        <View style={[styles.bulkSeamH, { backgroundColor: color }]} />
        <View style={[styles.bulkSeamV, { backgroundColor: color }]} />
      </View>
    </View>
  );
};

/**
 * 5. Offline / Sync Icon
 */
export const SyncNavIcon: React.FC<IconProps> = ({ color, size = 22 }) => {
  const circleSize = size * 0.7;
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={[
          styles.syncCircle,
          {
            width: circleSize,
            height: circleSize,
            borderRadius: circleSize / 2,
            borderColor: color,
          },
        ]}
      />
      <View style={[styles.syncArrowTop, { borderBottomColor: color }]} />
      <View style={[styles.syncArrowBottom, { borderTopColor: color }]} />
    </View>
  );
};

/**
 * 6. History / Clock Icon
 */
export const HistoryNavIcon: React.FC<IconProps> = ({ color, size = 18 }) => {
  const circleSize = size * 0.78;
  return (
    <View style={[styles.center, { width: size, height: size }]}>
      <View
        style={[
          styles.historyCircle,
          {
            width: circleSize,
            height: circleSize,
            borderRadius: circleSize / 2,
            borderColor: color,
          },
        ]}
      >
        <View
          style={[
            styles.historyHandVertical,
            {
              height: circleSize * 0.3,
              backgroundColor: color,
            },
          ]}
        />
        <View
          style={[
            styles.historyHandHorizontal,
            {
              width: circleSize * 0.26,
              backgroundColor: color,
            },
          ]}
        />
      </View>
      <View
        style={[
          styles.historyArrowHead,
          {
            borderRightColor: color,
            borderTopColor: color,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Home
  homeRoof: {
    width: 0,
    height: 0,
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  homeBody: {
    marginTop: -1,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  homeDoor: {
    backgroundColor: '#260F03',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  // Billing
  billingSheet: {
    borderWidth: 1.5,
    borderRadius: 2.5,
    paddingHorizontal: 2,
    paddingVertical: 3,
    justifyContent: 'space-evenly',
  },
  billingLine1: {
    height: 1.5,
    width: '65%',
    borderRadius: 1,
  },
  billingLine2: {
    height: 1.5,
    width: '85%',
    borderRadius: 1,
  },
  billingLine3: {
    height: 1.5,
    width: '50%',
    borderRadius: 1,
  },
  billingBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  billingPlusText: {
    color: '#260F03',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 10,
  },
  // Products
  bagHandle: {
    borderWidth: 1.5,
    borderBottomWidth: 0,
    marginBottom: -1,
  },
  bagBody: {
    borderWidth: 1.5,
    borderRadius: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bagDetail: {
    height: 1.5,
    borderRadius: 1,
  },
  // Bulk Order
  bulkBackBox: {
    borderWidth: 1.2,
    borderRadius: 2,
    position: 'absolute',
    top: 1,
    right: 2,
    opacity: 0.7,
  },
  bulkFrontBox: {
    borderWidth: 1.5,
    borderRadius: 2.5,
    position: 'absolute',
    bottom: 1,
    left: 1,
    backgroundColor: '#260F03',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulkSeamH: {
    width: '100%',
    height: 1.2,
  },
  bulkSeamV: {
    height: '100%',
    width: 1.2,
    position: 'absolute',
  },
  // Sync
  syncCircle: {
    borderWidth: 1.5,
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  syncArrowTop: {
    position: 'absolute',
    top: 1,
    right: 2,
    width: 0,
    height: 0,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderBottomWidth: 4.5,
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    transform: [{ rotate: '45deg' }],
  },
  syncArrowBottom: {
    position: 'absolute',
    bottom: 1,
    left: 2,
    width: 0,
    height: 0,
    borderLeftWidth: 3,
    borderRightWidth: 3,
    borderTopWidth: 4.5,
    borderStyle: 'solid',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    transform: [{ rotate: '45deg' }],
  },
  // History
  historyCircle: {
    borderWidth: 1.75,
    borderLeftColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-20deg' }],
  },
  historyHandVertical: {
    width: 1.6,
    position: 'absolute',
    top: '22%',
    borderRadius: 1,
    transform: [{ rotate: '20deg' }],
  },
  historyHandHorizontal: {
    height: 1.6,
    position: 'absolute',
    left: '48%',
    top: '48%',
    borderRadius: 1,
    transform: [{ rotate: '20deg' }],
  },
  historyArrowHead: {
    position: 'absolute',
    top: 2,
    left: 1,
    width: 5,
    height: 5,
    borderRightWidth: 1.75,
    borderTopWidth: 1.75,
    transform: [{ rotate: '190deg' }],
  },
});
