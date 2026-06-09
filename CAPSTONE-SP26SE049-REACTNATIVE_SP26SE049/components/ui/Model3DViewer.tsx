/**
 * Model3DViewer.tsx
 *
 * Renders the actual mieng_phat_am_L.glb 3D mouth model
 * using @react-three/fiber (native) + @react-three/drei (native).
 *
 * The GLB file contains:
 *   - 5 meshes: model_0, model_1, model_2, model_0.001, model_1.001
 *   - Armature with bones: Bone, Bone.001 … Bone.014
 *   - Materials: Zirconium Dioxide (teeth), 材质.001 (tissue)
 *
 * We expose:
 *   - Camera-orbit style controls via OrbitControls
 *   - Auto-rotate option
 *   - Ambient + directional lighting to show the anatomy
 */

import React, { Suspense, forwardRef, useImperativeHandle, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { Canvas } from '@react-three/fiber/native';
import { useGLTF, OrbitControls, Environment, Center, useAnimations } from '@react-three/drei/native';
import * as THREE from 'three';
import { COLORS } from '@/utils/constants';

// ─── Model Component ──────────────────────────────────────────────────────────
export interface Model3DViewerRef {
  playAnimation: () => void;
}

const MouthModel3D = forwardRef((
  { animationName }: { animationName: string },
  ref: React.Ref<Model3DViewerRef>
) => {
  const { scene, animations } = useGLTF(require('@/assets/Pronunciation.glb')) as any;
  const { actions } = useAnimations(animations, scene);

  useEffect(() => {
    scene.traverse((child: any) => {
      if (child.isMesh) {
        // Disable shadow casting/receiving to eliminate jagged black shadow acne/artifacts
        child.castShadow = false;
        child.receiveShadow = false;

        if (child.material) {
          const mat = child.material;
          const matName = mat.name || '';
          const childName = child.name || '';

          // Ensure double-sided rendering so inside of mouth/teeth is visible
          mat.side = THREE.DoubleSide;

          // Disable transparency setting to prevent sorting/invisible bugs on mobile
          mat.transparent = false;
          mat.alphaTest = 0;

          // Check if mesh or material represents teeth
          const isTeeth = 
            matName.toLowerCase().includes('zirconium') || 
            matName.toLowerCase().includes('tooth') || 
            matName.toLowerCase().includes('teeth') || 
            childName.toLowerCase().includes('zirconium') || 
            childName.toLowerCase().includes('tooth') || 
            childName.toLowerCase().includes('teeth') || 
            childName.includes('0.001') || 
            childName.includes('1.001');

          if (isTeeth) {
            mat.color = new THREE.Color('#FFFFFF');
            mat.metalness = 0.1;
            mat.roughness = 0.1; // Polished teeth
          } else {
            // Gums, tissue, tongue
            mat.color = new THREE.Color('#D88C82'); // Peach pink
            mat.metalness = 0.05;
            mat.roughness = 0.3; // Wet and glossy tissue
          }

          mat.needsUpdate = true;
        }
      }
    });
  }, [scene]);

  useImperativeHandle(ref, () => ({
    playAnimation: () => {
      // Find the animation action by fuzzy/substring matching to support Blender's 'Armature|N' structure
      const targetKey = Object.keys(actions).find(
        (key) =>
          key.toLowerCase() === animationName.toLowerCase() ||
          key.toLowerCase().includes(`|${animationName.toLowerCase()}`) ||
          key.toLowerCase().includes(animationName.toLowerCase())
      );

      if (targetKey) {
        const action = actions[targetKey];
        if (action) {
          action.reset();
          action.setLoop(THREE.LoopOnce, 1);
          action.clampWhenFinished = true;
          action.play();
          console.log("[MouthModel3D] Played animation:", targetKey);
        }
      } else {
        console.warn(
          "[MouthModel3D] Animation key not found for:",
          animationName,
          "Available keys:",
          Object.keys(actions)
        );
      }
    },
  }));

  // Fix model rotation/position if needed to match previous look
  return (
    <Center>
      <primitive
        object={scene}
        scale={24.0}
        rotation={[0.1, -0.3, 0]}
        position={[0, -0.5, 0]}
      />
    </Center>
  );
});

// ─── Loader fallback ──────────────────────────────────────────────────────────
function LoadingFallback() {
  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color={COLORS.primary} />
      <Text style={styles.loadingText}>Đang tải mô hình 3D...</Text>
    </View>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
interface Model3DViewerProps {
  style?: any;
  autoRotate?: boolean;
  animationName?: string;
}

const Model3DViewer = forwardRef<Model3DViewerRef, Model3DViewerProps>(({
  style,
  autoRotate = true,
  animationName = 'N',
}, ref) => {
  return (
    <View style={[styles.container, style]}>
      <Suspense fallback={<LoadingFallback />}>
        <Canvas
          style={styles.canvas}
          camera={{ position: [0, 0, 4], fov: 45 }}
          gl={{ antialias: true }}
        >
          {/* Lighting */}
          <ambientLight intensity={0.7} />
          <directionalLight
            position={[5, 8, 5]}
            intensity={1.5}
          />
          <directionalLight
            position={[-4, 2, -3]}
            intensity={0.5}
            color="#ffd0c0"
          />
          <pointLight position={[0, -2, 3]} intensity={0.6} color="#ffe8d8" />

          {/* Model */}
          <MouthModel3D ref={ref} key={animationName} animationName={animationName} />

          {/* Orbit Controls */}
          <OrbitControls
            enablePan={false}
            enableZoom={true}
            minDistance={2}
            maxDistance={8}
            autoRotate={autoRotate}
            autoRotateSpeed={1.5}
            minPolarAngle={Math.PI / 6}
            maxPolarAngle={Math.PI * 0.75}
          />
        </Canvas>
      </Suspense>

      {/* 3D badge overlay */}
      <View style={styles.badge3d} pointerEvents="none">
        <Text style={styles.badge3dText}>🦷 GLB Model 3D</Text>
      </View>

      {/* Interaction hint */}
      <View style={styles.hint} pointerEvents="none">
        <Text style={styles.hintText}>Kéo để xoay • Chụm để zoom</Text>
      </View>
    </View>
  );
});

export default Model3DViewer;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  canvas: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: 'white',
  },
  loadingText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  badge3d: {
    position: 'absolute',
    top: 10,
    left: 12,
    backgroundColor: 'rgba(124,58,237,0.9)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badge3dText: {
    color: 'white',
    fontWeight: '900',
    fontSize: 9,
    letterSpacing: 0.5,
  },
  hint: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  hintText: {
    color: '#94A3B8',
    fontSize: 9,
    fontWeight: '700',
  },
});
