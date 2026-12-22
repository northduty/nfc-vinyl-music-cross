import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Colors } from '../theme/colors';

interface VinylTurntableProps {
  title: string;
  accentColor: string;
  isSpinning: boolean;
  onPressDisc: () => void;
  size?: number;
}

export function VinylTurntable({
  title,
  accentColor,
  isSpinning,
  onPressDisc,
  size = 256,
}: VinylTurntableProps) {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const armAnim = useRef(new Animated.Value(isSpinning ? 1 : 0)).current;
  const spinLoopRef = useRef<Animated.CompositeAnimation | null>(null);
  const currentDegRef = useRef(0);

  useEffect(() => {
    const listenerId = spinAnim.addListener(({ value }) => {
      currentDegRef.current = value % 360;
    });
    return () => {
      spinAnim.removeListener(listenerId);
    };
  }, [spinAnim]);

  useEffect(() => {
    Animated.timing(armAnim, {
      toValue: isSpinning ? 1 : 0,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    if (isSpinning) {
      const startDeg = currentDegRef.current;
      spinAnim.setValue(startDeg);
      const loop = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: startDeg + 360,
          duration: 11000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      spinLoopRef.current = loop;
      loop.start();
    } else {
      spinLoopRef.current?.stop();
      spinLoopRef.current = null;
    }

    return () => {
      spinLoopRef.current?.stop();
    };
  }, [armAnim, isSpinning, spinAnim]);

  const discRotate = spinAnim.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  const armRotate = armAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-26deg', '4deg'],
  });

  const half = size / 2;
  const grooves = [0.88, 0.81, 0.74, 0.67, 0.6, 0.53];

  return (
    <View style={[styles.container, { width: size + 44, height: size + 24 }]}>
      {/* 唱机木质底座光晕 */}
      <View
        style={[
          styles.platterHalo,
          {
            width: size + 16,
            height: size + 16,
            borderRadius: (size + 16) / 2,
            borderColor: isSpinning ? Colors.brassGold : Colors.subtleBorder,
          },
        ]}
      />

      {/* 可点击旋转的黑胶唱片 */}
      <Pressable onPress={onPressDisc} style={styles.discPressable}>
        <Animated.View
          style={{
            width: size,
            height: size,
            transform: [{ rotate: discRotate }],
          }}
        >
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Defs>
              <LinearGradient id="vinylSheen" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#2A2623" />
                <Stop offset="45%" stopColor="#141312" />
                <Stop offset="70%" stopColor="#26221F" />
                <Stop offset="100%" stopColor="#121110" />
              </LinearGradient>
            </Defs>
            <Circle
              cx={half}
              cy={half}
              r={half - 2}
              fill="url(#vinylSheen)"
              stroke={Colors.vinylGroove}
              strokeWidth={2}
            />
            {grooves.map((ratio) => (
              <Circle
                key={ratio}
                cx={half}
                cy={half}
                r={half * ratio}
                fill="none"
                stroke="#2E2A27"
                strokeWidth={1}
                strokeOpacity={0.75}
              />
            ))}
            {/* 中心彩色厂牌贴纸 */}
            <Circle
              cx={half}
              cy={half}
              r={half * 0.36}
              fill={accentColor}
              stroke={Colors.brassGold}
              strokeWidth={2}
            />
            <Circle
              cx={half}
              cy={half}
              r={half * 0.3}
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth={1}
            />
            {/* 中心轴孔 */}
            <Circle cx={half} cy={half} r={8} fill={Colors.obsidianBg} stroke={Colors.brassGold} strokeWidth={1.5} />
          </Svg>
          <View pointerEvents="none" style={styles.centerLabelWrap}>
            <Text numberOfLines={1} style={styles.centerLabelText}>
              {title.slice(0, 8)}
            </Text>
          </View>
        </Animated.View>
      </Pressable>

      {/* 右上角黄铜唱臂 */}
      <View pointerEvents="none" style={styles.tonearmPivotWrap}>
        <Animated.View
          style={[
            styles.tonearmPivot,
            {
              transform: [{ rotate: armRotate }],
            },
          ]}
        >
          <Svg width={64} height={156} viewBox="0 0 64 156">
            <Circle cx={38} cy={22} r={16} fill={Colors.walnutSurfaceHigh} stroke={Colors.brassGold} strokeWidth={2.5} />
            <Circle cx={38} cy={22} r={6} fill={Colors.brassGold} />
            <Rect x={35} y={32} width={5} height={88} rx={2.5} fill={Colors.brassGold} />
            <Rect
              x={22}
              y={114}
              width={18}
              height={28}
              rx={4}
              fill={Colors.walnutSurfaceHigh}
              stroke={Colors.brassGold}
              strokeWidth={1.5}
              transform="rotate(20 31 128)"
            />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  platterHalo: {
    position: 'absolute',
    borderWidth: 1.5,
    backgroundColor: Colors.walnutSurface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
  discPressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLabelWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 34,
  },
  centerLabelText: {
    color: Colors.obsidianBg,
    fontSize: 10,
    fontWeight: '700',
    maxWidth: 74,
    textAlign: 'center',
  },
  tonearmPivotWrap: {
    position: 'absolute',
    top: -6,
    right: -4,
    width: 64,
    height: 156,
  },
  tonearmPivot: {
    width: 64,
    height: 156,
    transformOrigin: '38px 22px',
  },
});
