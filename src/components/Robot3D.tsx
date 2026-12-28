"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshWobbleMaterial } from "@react-three/drei";
import { useRef } from "react";
import * as THREE from "three";

// ===== 3D Robot Head =====
function RobotHead() {
  const headRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Mesh>(null);
  const rightEyeRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime();

    if (headRef.current) {
      // Gentle rotation + mouse follow
      headRef.current.rotation.y = THREE.MathUtils.lerp(
        headRef.current.rotation.y,
        pointer.x * 0.5 + Math.sin(t * 0.5) * 0.2,
        0.05
      );
      headRef.current.rotation.x = THREE.MathUtils.lerp(
        headRef.current.rotation.x,
        -pointer.y * 0.15 + Math.sin(t * 0.3) * 0.05,
        0.05
      );
    }

    // Eyes glow pulse
    const glow = (Math.sin(t * 2) + 1) / 2;
    if (leftEyeRef.current) {
      const mat = leftEyeRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 2 + glow * 3;
    }
    if (rightEyeRef.current) {
      const mat = rightEyeRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 2 + glow * 3;
    }
  });

  return (
    <group ref={headRef} scale={1.5}>
      {/* Head */}
      <mesh castShadow>
        <boxGeometry args={[1.6, 1.4, 1.4]} />
        <MeshWobbleMaterial
          color="#f5f5f5"
          factor={0.1}
          speed={1}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>

      {/* Face plate */}
      <mesh position={[0, 0, 0.71]}>
        <planeGeometry args={[1.4, 1.2]} />
        <meshStandardMaterial color="#ffffff" roughness={0.2} metalness={0.6} />
      </mesh>

      {/* Left Eye - Orange */}
      <mesh ref={leftEyeRef} position={[-0.35, 0.15, 0.72]}>
        <sphereGeometry args={[0.18, 32, 32]} />
        <meshStandardMaterial
          color="#ff6b00"
          emissive="#ff6b00"
          emissiveIntensity={3}
          toneMapped={false}
        />
      </mesh>

      {/* Right Eye - Orange */}
      <mesh ref={rightEyeRef} position={[0.35, 0.15, 0.72]}>
        <sphereGeometry args={[0.18, 32, 32]} />
        <meshStandardMaterial
          color="#ff6b00"
          emissive="#ff6b00"
          emissiveIntensity={3}
          toneMapped={false}
        />
      </mesh>

      {/* Mouth - Black smile */}
      <mesh position={[0, -0.3, 0.72]}>
        <boxGeometry args={[0.7, 0.08, 0.02]} />
        <meshStandardMaterial color="#000000" />
      </mesh>

      {/* Antenna */}
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.5, 16]} />
        <meshStandardMaterial color="#ff6b00" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <sphereGeometry args={[0.12, 32, 32]} />
        <meshStandardMaterial
          color="#ff6b00"
          emissive="#ff6b00"
          emissiveIntensity={4}
          toneMapped={false}
        />
      </mesh>

      {/* Ear - Left */}
      <mesh position={[-0.9, 0, 0]}>
        <boxGeometry args={[0.2, 0.5, 0.5]} />
        <meshStandardMaterial color="#ff6b00" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* Ear - Right */}
      <mesh position={[0.9, 0, 0]}>
        <boxGeometry args={[0.2, 0.5, 0.5]} />
        <meshStandardMaterial color="#ff6b00" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  );
}

// ===== Robot Body =====
function RobotBody() {
  const bodyRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (bodyRef.current) {
      bodyRef.current.scale.y = 1 + Math.sin(t * 1.5) * 0.03;
    }
  });

  return (
    <group ref={bodyRef} position={[0, -2.2, 0]} scale={1.5}>
      {/* Torso */}
      <mesh castShadow>
        <boxGeometry args={[1.8, 1.6, 1]} />
        <MeshWobbleMaterial
          color="#f0f0f0"
          factor={0.05}
          speed={1}
          roughness={0.3}
          metalness={0.5}
        />
      </mesh>

      {/* Chest plate - Orange */}
      <mesh position={[0, 0.2, 0.51]}>
        <planeGeometry args={[1.2, 0.8]} />
        <meshStandardMaterial
          color="#ff6b00"
          emissive="#ff6b00"
          emissiveIntensity={0.8}
          toneMapped={false}
        />
      </mesh>

      {/* Core/Heart - Orange pulsing */}
      <mesh position={[0, 0.2, 0.55]}>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshStandardMaterial
          color="#ff6b00"
          emissive="#ff6b00"
          emissiveIntensity={4}
          toneMapped={false}
        />
      </mesh>

      {/* Left Arm */}
      <group position={[-1.3, 0.3, 0]}>
        <mesh>
          <boxGeometry args={[0.4, 1.4, 0.4]} />
          <meshStandardMaterial color="#e0e0e0" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.85, 0]}>
          <sphereGeometry args={[0.25, 32, 32]} />
          <meshStandardMaterial
            color="#ff6b00"
            emissive="#ff6b00"
            emissiveIntensity={2}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Right Arm */}
      <group position={[1.3, 0.3, 0]}>
        <mesh>
          <boxGeometry args={[0.4, 1.4, 0.4]} />
          <meshStandardMaterial color="#e0e0e0" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.85, 0]}>
          <sphereGeometry args={[0.25, 32, 32]} />
          <meshStandardMaterial
            color="#ff6b00"
            emissive="#ff6b00"
            emissiveIntensity={2}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

// ===== Orange Rings =====
function OrangeRings() {
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ring1Ref.current) {
      ring1Ref.current.rotation.x = t * 0.5;
      ring1Ref.current.rotation.z = t * 0.3;
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.x = -t * 0.4;
      ring2Ref.current.rotation.y = t * 0.6;
    }
  });

  return (
    <group>
      <mesh ref={ring1Ref} position={[0, -1, 0]} scale={1.5}>
        <torusGeometry args={[2.5, 0.04, 16, 100]} />
        <meshStandardMaterial
          color="#ff6b00"
          emissive="#ff6b00"
          emissiveIntensity={3}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={ring2Ref} position={[0, -1, 0]} scale={1.5}>
        <torusGeometry args={[3, 0.03, 16, 100]} />
        <meshStandardMaterial
          color="#ff8c33"
          emissive="#ff8c33"
          emissiveIntensity={2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

// ===== Complete Robot =====
function Robot() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock, pointer }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      // Float animation
      groupRef.current.position.y = Math.sin(t * 0.8) * 0.2;
      // Mouse tracking
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        pointer.x * 0.4,
        0.04
      );
    }
  });

  return (
    <group ref={groupRef}>
      <RobotHead />
      <RobotBody />
      <OrangeRings />
    </group>
  );
}

// ===== Main Export =====
export default function Robot3D() {
  return (
    <div className="w-full h-[320px] sm:h-[450px] lg:h-[550px]">
      <Canvas
        camera={{ position: [0, 0, 8], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        {/* Lighting - White + Orange */}
        <ambientLight intensity={1} />
        <pointLight position={[5, 5, 5]} intensity={1.5} color="#ff6b00" />
        <pointLight position={[-5, -5, 5]} intensity={0.8} color="#ffffff" />
        <spotLight
          position={[0, 5, 5]}
          angle={0.5}
          penumbra={1}
          intensity={1}
          color="#ff8c33"
        />

        {/* The Robot */}
        <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
          <Robot />
        </Float>
      </Canvas>
    </div>
  );
}
