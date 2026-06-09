import React, { useEffect } from 'react';
import { View } from 'react-native';
import Svg, {
  Path,
  G,
  Defs,
  RadialGradient,
  LinearGradient,
  Stop,
  Ellipse,
  Text as SvgText,
  Circle,
  Rect,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);

/**
 * Cross-section (sagittal) view of the mouth for each viseme.
 * Each state defines positions for tongue body, tongue tip, and jaw drop.
 *
 * Coordinate space: viewBox "0 0 300 200"
 *  - Hard palate arc: top center
 *  - Alveolar ridge: front-top
 *  - Teeth: front
 *  - Velum (soft palate): back-top
 *  - Tongue body rests in lower half
 */

interface CrossSectionState {
  // Tongue tip (x, y)
  tipX: number;
  tipY: number;
  // Tongue body control points for a bezier curve
  // (bodyCpX, bodyCpY, bodyEndX, bodyEndY)
  bodyCpX: number;
  bodyCpY: number;
  bodyEndX: number;
  bodyEndY: number;
  // Jaw opening: 0 = closed, 1 = fully open
  jawDrop: number;
  // Label describing position
  label: string;
  // Color of tongue tip (highlight)
  tipColor: string;
}

const CROSS_SECTIONS: Record<string, CrossSectionState> = {
  rest: {
    tipX: 105, tipY: 125,
    bodyCpX: 155, bodyCpY: 130,
    bodyEndX: 220, bodyEndY: 138,
    jawDrop: 0,
    label: 'Nghỉ',
    tipColor: '#e05070',
  },
  n: {
    // Tip touches alveolar ridge (upper front)
    tipX: 108, tipY: 88,
    bodyCpX: 150, bodyCpY: 108,
    bodyEndX: 220, bodyEndY: 132,
    jawDrop: 0.15,
    label: 'N — Đầu lưỡi chạm ngạc',
    tipColor: '#d93060',
  },
  l: {
    // Tip touches alveolar ridge strongly
    tipX: 110, tipY: 85,
    bodyCpX: 152, bodyCpY: 110,
    bodyEndX: 220, bodyEndY: 132,
    jawDrop: 0.2,
    label: 'L — Đầu lưỡi chạm nướu',
    tipColor: '#d93060',
  },
  s: {
    // Tip near but not touching, groove formed
    tipX: 115, tipY: 97,
    bodyCpX: 155, bodyCpY: 112,
    bodyEndX: 220, bodyEndY: 135,
    jawDrop: 0.1,
    label: 'S — Đầu lưỡi uốn, hơi mạnh',
    tipColor: '#c8286a',
  },
  x: {
    // Blade touches, flat tongue
    tipX: 118, tipY: 100,
    bodyCpX: 158, bodyCpY: 112,
    bodyEndX: 220, bodyEndY: 135,
    jawDrop: 0.1,
    label: 'X — Mặt lưỡi phẳng, hơi nhẹ',
    tipColor: '#c8286a',
  },
  d: {
    // Tongue body humped at front
    tipX: 120, tipY: 92,
    bodyCpX: 158, bodyCpY: 102,
    bodyEndX: 220, bodyEndY: 132,
    jawDrop: 0.25,
    label: 'D — Mặt lưỡi sát ngạc cứng',
    tipColor: '#b82060',
  },
  gi: {
    // Similar to D, slightly back
    tipX: 122, tipY: 95,
    bodyCpX: 162, bodyCpY: 105,
    bodyEndX: 222, bodyEndY: 133,
    jawDrop: 0.22,
    label: 'GI — Mặt lưỡi xát nhẹ',
    tipColor: '#b82060',
  },
  r: {
    // Curled tip near palate, strong friction
    tipX: 118, tipY: 90,
    bodyCpX: 160, bodyCpY: 110,
    bodyEndX: 222, bodyEndY: 135,
    jawDrop: 0.3,
    label: 'R — Đầu lưỡi rung',
    tipColor: '#a81858',
  },
  tr: {
    // Tip curled back to palate
    tipX: 115, tipY: 88,
    bodyCpX: 158, bodyCpY: 108,
    bodyEndX: 222, bodyEndY: 134,
    jawDrop: 0.35,
    label: 'TR — Đầu lưỡi cuộn mạnh',
    tipColor: '#a81858',
  },
  ch: {
    // Blade+body against palate
    tipX: 120, tipY: 92,
    bodyCpX: 162, bodyCpY: 100,
    bodyEndX: 222, bodyEndY: 132,
    jawDrop: 0.25,
    label: 'CH — Mặt lưỡi bật hơi',
    tipColor: '#a81858',
  },
  // Vowels — tongue position in mouth
  a: {
    // Wide open, tongue low
    tipX: 112, tipY: 138,
    bodyCpX: 160, bodyCpY: 148,
    bodyEndX: 222, bodyEndY: 150,
    jawDrop: 0.6,
    label: 'A — Miệng mở rộng',
    tipColor: '#e05070',
  },
  e: {
    // Tongue front-mid
    tipX: 112, tipY: 118,
    bodyCpX: 155, bodyCpY: 125,
    bodyEndX: 220, bodyEndY: 140,
    jawDrop: 0.35,
    label: 'E — Lưỡi trước, miệng mở',
    tipColor: '#d84060',
  },
  i: {
    // High front vowel
    tipX: 110, tipY: 105,
    bodyCpX: 152, bodyCpY: 110,
    bodyEndX: 220, bodyEndY: 132,
    jawDrop: 0.12,
    label: 'I — Lưỡi cao phía trước',
    tipColor: '#d04060',
  },
  o: {
    // Back rounded vowel
    tipX: 115, tipY: 128,
    bodyCpX: 162, bodyCpY: 125,
    bodyEndX: 225, bodyEndY: 130,
    jawDrop: 0.45,
    label: 'O — Lưỡi sau, môi tròn',
    tipColor: '#d84060',
  },
  u: {
    // Back high rounded
    tipX: 115, tipY: 120,
    bodyCpX: 165, bodyCpY: 118,
    bodyEndX: 228, bodyEndY: 125,
    jawDrop: 0.3,
    label: 'U — Lưỡi sau cao, môi tròn',
    tipColor: '#d04060',
  },
  ư: {
    // Central back
    tipX: 115, tipY: 120,
    bodyCpX: 162, bodyCpY: 118,
    bodyEndX: 225, bodyEndY: 126,
    jawDrop: 0.28,
    label: 'Ư — Lưỡi sau, môi không tròn',
    tipColor: '#d04060',
  },
  ơ: {
    // Mid back
    tipX: 115, tipY: 125,
    bodyCpX: 162, bodyCpY: 122,
    bodyEndX: 225, bodyEndY: 130,
    jawDrop: 0.4,
    label: 'Ơ — Lưỡi sau, miệng mở vừa',
    tipColor: '#d84060',
  },
};

function getState(viseme: string): CrossSectionState {
  return CROSS_SECTIONS[viseme] || CROSS_SECTIONS.rest;
}

export type ViewMode = '2d' | '3d';

interface MouthCrossSectionProps {
  viseme: string;
  style?: any;
}

export const MouthCrossSection: React.FC<MouthCrossSectionProps> = ({
  viseme,
  style,
}) => {
  // Shared values for tongue animation
  const tipX = useSharedValue(105);
  const tipY = useSharedValue(125);
  const bodyCpX = useSharedValue(155);
  const bodyCpY = useSharedValue(130);
  const bodyEndX = useSharedValue(220);
  const bodyEndY = useSharedValue(138);
  const jawDrop = useSharedValue(0);

  useEffect(() => {
    const state = getState(viseme);
    const cfg = { damping: 15, stiffness: 120 };

    tipX.value = withSpring(state.tipX, cfg);
    tipY.value = withSpring(state.tipY, cfg);
    bodyCpX.value = withSpring(state.bodyCpX, cfg);
    bodyCpY.value = withSpring(state.bodyCpY, cfg);
    bodyEndX.value = withSpring(state.bodyEndX, cfg);
    bodyEndY.value = withSpring(state.bodyEndY, cfg);
    jawDrop.value = withSpring(state.jawDrop, cfg);
  }, [viseme]);

  // Jaw: lower jaw bone and chin move down based on jawDrop
  const jawProps = useAnimatedProps(() => {
    const drop = jawDrop.value * 28;
    // Lower jaw outline path that drops down
    // Base shape: M 80,155 Q 140,165 240,158 L 248,175 Q 180,185 100,180 Z
    const y1 = 155 + drop;
    const y2 = 165 + drop;
    const y3 = 158 + drop;
    const y4 = 175 + drop;
    const y5 = 185 + drop;
    const y6 = 180 + drop;
    return {
      d: `M 80,${y1} Q 140,${y2} 240,${y3} L 248,${y4} Q 180,${y5} 100,${y6} Z`,
    };
  });

  // Lower teeth row drops with jaw
  const lowerTeethProps = useAnimatedProps(() => {
    const drop = jawDrop.value * 28;
    const y1 = 152 + drop;
    const y2 = 148 + drop;
    return {
      d: `M 86,${y1} L 235,${y2}`,
    };
  });

  // Tongue body — a filled bezier path
  const tongueProps = useAnimatedProps(() => {
    const tx = tipX.value;
    const ty = tipY.value;
    const cx = bodyCpX.value;
    const cy = bodyCpY.value;
    const ex = bodyEndX.value;
    const ey = bodyEndY.value;
    const drop = jawDrop.value * 28;

    // The tongue body: starts at back (bodyEnd), curves to tip
    // then follows lower line back
    return {
      d:
        `M ${ex},${ey + drop * 0.5} ` +
        `Q ${cx},${cy + drop * 0.4} ${tx},${ty + drop * 0.3} ` +
        `Q ${tx - 4},${ty + 12 + drop * 0.3} ` +
        `${tx + 2},${ty + 18 + drop * 0.3} ` +
        `Q ${cx},${cy + 22 + drop * 0.4} ` +
        `${ex},${ey + 14 + drop * 0.5} Z`,
    };
  });

  // Tongue tip highlight dot
  const tongueTipProps = useAnimatedProps(() => {
    const drop = jawDrop.value * 28;
    return {
      cx: tipX.value,
      cy: tipY.value + drop * 0.3,
    };
  });

  const state = getState(viseme);

  return (
    <View style={style}>
      <Svg viewBox="0 0 300 200" width="100%" height="100%">
        <Defs>
          {/* Skin / tissue gradient */}
          <LinearGradient id="skinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#fde8d8" />
            <Stop offset="100%" stopColor="#f5c8a8" />
          </LinearGradient>
          {/* Palate gradient */}
          <LinearGradient id="palateGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#f5c0b0" />
            <Stop offset="100%" stopColor="#e8a898" />
          </LinearGradient>
          {/* Tongue gradient */}
          <RadialGradient id="tongueGrad3d" cx="40%" cy="40%" r="60%">
            <Stop offset="0%" stopColor="#f07088" />
            <Stop offset="100%" stopColor="#c84060" />
          </RadialGradient>
          {/* Cavity (mouth opening) */}
          <LinearGradient id="cavityGrad3d" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#1a0808" />
            <Stop offset="100%" stopColor="#0d0505" />
          </LinearGradient>
          {/* Pharynx gradient */}
          <LinearGradient id="pharynxGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#2a1010" />
            <Stop offset="100%" stopColor="#4a2020" />
          </LinearGradient>
          {/* Nose passage */}
          <LinearGradient id="noseGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#f8ddd0" />
            <Stop offset="100%" stopColor="#e8c0b0" />
          </LinearGradient>
        </Defs>

        {/* ============================
            SKULL / HEAD OUTLINE (side)
        ============================= */}
        {/* Main head silhouette */}
        <Path
          d="M 60,10 Q 40,10 30,30 Q 22,50 25,80 Q 28,110 38,130 Q 48,150 55,165 Q 62,178 75,185 L 100,188 Q 120,190 135,188 L 260,185 Q 268,182 270,175 L 272,160 Q 272,140 265,128 Q 258,116 250,105 Q 255,90 256,68 Q 258,40 248,22 Q 238,10 210,8 Q 180,6 150,6 Q 110,6 80,8 Z"
          fill="url(#skinGrad)"
          stroke="#c8a890"
          strokeWidth="2"
        />

        {/* ============================
            NASAL CAVITY (upper section)
        ============================= */}
        {/* Nose bridge and cavity */}
        <Path
          d="M 60,10 Q 70,30 72,55 Q 73,75 70,90 L 90,90 Q 88,70 87,50 Q 86,28 82,12 Z"
          fill="url(#noseGrad)"
          stroke="#d4a890"
          strokeWidth="1"
        />
        {/* Nasal passage label area */}
        <Path
          d="M 70,92 L 252,86 Q 256,86 256,90 L 256,100 Q 240,96 70,102 Z"
          fill="#e8c0b0"
          stroke="#d4a890"
          strokeWidth="1"
        />

        {/* ============================
            HARD PALATE (roof of mouth)
        ============================= */}
        <Path
          d="M 88,100 Q 130,96 180,97 Q 210,97 238,100"
          fill="none"
          stroke="#d4906880"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <Path
          d="M 88,100 Q 130,96 180,97 Q 210,97 238,100"
          fill="none"
          stroke="url(#palateGrad)"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Palate label */}
        <SvgText
          x="148"
          y="90"
          fontSize="7"
          fontWeight="bold"
          fill="#c87858"
          textAnchor="middle"
        >
          NGẠC CỨNG
        </SvgText>

        {/* ============================
            SOFT PALATE / VELUM
        ============================= */}
        <Path
          d="M 238,100 Q 248,104 252,112 Q 254,120 248,128 Q 244,134 238,136"
          fill="none"
          stroke="#e09080"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <SvgText
          x="260"
          y="116"
          fontSize="6.5"
          fontWeight="bold"
          fill="#c06848"
          textAnchor="start"
        >
          NGẠC MỀM
        </SvgText>

        {/* ============================
            ALVEOLAR RIDGE
        ============================= */}
        <Path
          d="M 88,100 Q 85,105 87,112"
          fill="none"
          stroke="#d4806858"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <SvgText
          x="58"
          y="107"
          fontSize="6"
          fontWeight="bold"
          fill="#c06848"
          textAnchor="middle"
        >
          Ổ RĂNG
        </SvgText>

        {/* ============================
            TEETH (upper)
        ============================= */}
        <Path
          d="M 85,112 L 235,104"
          stroke="#f5f0e8"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <Path
          d="M 85,112 L 235,104"
          stroke="#e8e0d0"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="6,3"
        />

        {/* ============================
            LOWER JAW (animated)
        ============================= */}
        <AnimatedPath
          animatedProps={jawProps}
          fill="#f0c8a8"
          stroke="#d4a080"
          strokeWidth="1.5"
        />

        {/* Lower teeth (animated with jaw) */}
        <AnimatedPath
          animatedProps={lowerTeethProps}
          stroke="#e8e0d0"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <AnimatedPath
          animatedProps={lowerTeethProps}
          stroke="#f5f0e8"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="6,3"
        />

        {/* ============================
            PHARYNX / THROAT
        ============================= */}
        <Path
          d="M 240,136 Q 258,145 262,162 Q 264,175 256,185 L 240,185 Q 248,175 246,162 Q 244,148 234,140 Z"
          fill="url(#pharynxGrad)"
          stroke="#4a2020"
          strokeWidth="1"
        />

        {/* ============================
            MOUTH CAVITY (opening)
        ============================= */}
        <Path
          d="M 56,113 Q 60,130 62,155 Q 62,170 65,178 L 82,180 Q 78,168 78,155 Q 77,135 78,113 Z"
          fill="url(#cavityGrad3d)"
        />

        {/* ============================
            LIPS (left side profile)
        ============================= */}
        {/* Upper lip */}
        <Path
          d="M 60,110 Q 65,107 72,110 Q 68,112 60,112 Z"
          fill="#c86070"
          stroke="#a04858"
          strokeWidth="1"
        />
        {/* Lower lip (moves slightly with jaw) */}
        <Path
          d="M 60,118 Q 65,122 73,120 Q 69,115 62,114 Z"
          fill="#d07080"
          stroke="#a04858"
          strokeWidth="1"
        />

        {/* ============================
            TONGUE (animated)
        ============================= */}
        <AnimatedPath
          animatedProps={tongueProps}
          fill="url(#tongueGrad3d)"
          stroke="#b84058"
          strokeWidth="1.5"
        />

        {/* Tongue tip highlight */}
        <AnimatedCircle
          animatedProps={tongueTipProps}
          r={5}
          fill="#f07088"
          opacity={0.8}
        />

        {/* ============================
            AIRFLOW ARROWS for N/nasal
        ============================= */}
        {viseme === 'n' && (
          <G opacity={0.7}>
            {/* Arrow going up through nasal passage */}
            <Path
              d="M 72,90 L 72,72 M 72,72 L 68,78 M 72,72 L 76,78"
              stroke="#49B6E5"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M 72,80 L 72,62 M 72,62 L 68,68 M 72,62 L 76,68"
              stroke="#49B6E5"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.5}
            />
            <SvgText x="78" y="78" fontSize="7" fill="#49B6E5" fontWeight="bold">
              KHÍ MŨI
            </SvgText>
          </G>
        )}

        {/* Airflow arrow for fricatives (S, X, TR, CH, R) */}
        {['s', 'x', 'tr', 'ch', 'r'].includes(viseme) && (
          <G opacity={0.65}>
            <Path
              d="M 62,112 L 46,112 M 46,112 L 52,109 M 46,112 L 52,115"
              stroke="#49B6E5"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M 62,112 L 38,112 M 38,112 L 44,109 M 38,112 L 44,115"
              stroke="#49B6E5"
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.5}
            />
            <SvgText x="40" y="107" fontSize="7" fill="#49B6E5" fontWeight="bold">
              HƠI
            </SvgText>
          </G>
        )}

        {/* ============================
            ANATOMY LABELS
        ============================= */}
        {/* Tongue label */}
        <SvgText
          x="175"
          y="170"
          fontSize="8"
          fontWeight="bold"
          fill="#c84060"
          textAnchor="middle"
        >
          LƯỠI
        </SvgText>

        {/* Current viseme position label */}
        <Rect
          x="56"
          y="8"
          width="170"
          height="16"
          rx="8"
          fill="white"
          fillOpacity={0.85}
          stroke="#49B6E5"
          strokeWidth="1.2"
        />
        <SvgText
          x="141"
          y="19"
          fontSize="7.5"
          fontWeight="bold"
          fill="#49B6E5"
          textAnchor="middle"
        >
          {state.label}
        </SvgText>

        {/* Pharynx label */}
        <SvgText
          x="264"
          y="155"
          fontSize="6.5"
          fontWeight="bold"
          fill="#e8a080"
          textAnchor="start"
        >
          HỌNG
        </SvgText>

        {/* Lips label */}
        <SvgText
          x="30"
          y="116"
          fontSize="6.5"
          fontWeight="bold"
          fill="#c86070"
          textAnchor="middle"
        >
          MÔI
        </SvgText>

        {/* ============================
            GRID / DEPTH LINES (3D feel)
        ============================= */}
        {/* Subtle depth shading on edges */}
        <Path
          d="M 28,40 Q 24,70 28,110"
          fill="none"
          stroke="#c8a890"
          strokeWidth="1.5"
          opacity={0.4}
        />
      </Svg>
    </View>
  );
};

export default MouthCrossSection;
