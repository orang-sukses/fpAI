"use client";

import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, ContactShadows, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';

const categories = [
  // Bins layout: Red(+Z), Green(+X), Grey(-Z), Yellow(-X)
  { id: 'B3', label: 'E-WASTE\nS. ELEKTRONIK', color: '#dc2626', angle: 0 },              // Merah
  { id: 'Organik', label: 'BAHAN KOMPOS\nSISA MAKANAN', color: '#16a34a', angle: Math.PI / 2 }, // Hijau
  { id: 'Residu', label: 'RESIDU\nSULIT DIDAUR', color: '#475569', angle: Math.PI },      // Abu-abu
  { id: 'Anorganik', label: 'ANORGANIK\nBERNILAI JUAL', color: '#eab308', angle: -Math.PI / 2 },// Kuning (gabungan plastik, kaleng, kertas, dus)
];

function HollowBin({ position, color, rotationY, label }: { position: [number, number, number], color: string, rotationY: number, label: string }) {
  const t = 0.06; // thickness
  const w = 2.0;  // much wider bins
  const h = 2.5;  // taller bins
  const d = 2.0;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Bottom face at y=0 */}
      <mesh position={[0, t/2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, t, d]}/>
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      {/* Front */}
      <group position={[0, h/2, d/2 - t/2]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w, h, t]}/>
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
        {/* Label on the front */}
        <Text 
          position={[0, h/2 - 0.4, t/2 + 0.01]} 
          fontSize={0.2} 
          color="white" 
          anchorX="center" 
          anchorY="middle"
          textAlign="center"
          fontWeight="bold"
          outlineWidth={0.01}
          outlineColor="#000000"
          outlineOpacity={0.5}
        >
          {label}
        </Text>
      </group>
      {/* Back */}
      <mesh position={[0, h/2, -d/2 + t/2]} castShadow receiveShadow>
        <boxGeometry args={[w, h, t]}/>
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      {/* Left */}
      <mesh position={[w/2 - t/2, h/2, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, h, d]}/>
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      {/* Right */}
      <mesh position={[-w/2 + t/2, h/2, 0]} castShadow receiveShadow>
        <boxGeometry args={[t, h, d]}/>
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
    </group>
  );
}

function HardwarePlatform({ activeCategory }: { activeCategory: string }) {
  const panGroup = useRef<THREE.Group>(null);
  const tiltGroup = useRef<THREE.Group>(null);
  
  const targetCategory = categories.find(c => activeCategory?.includes(c.id));
  const targetPan = targetCategory ? targetCategory.angle : 0;
  // Tilt downwards to drop the waste
  const targetTilt = targetCategory ? Math.PI / 3.5 : 0; 

  useFrame((state, delta) => {
    if (panGroup.current && tiltGroup.current) {
      panGroup.current.rotation.y = THREE.MathUtils.damp(
        panGroup.current.rotation.y,
        targetPan,
        5,
        delta
      );
      tiltGroup.current.rotation.x = THREE.MathUtils.damp(
        tiltGroup.current.rotation.x,
        targetTilt,
        6,
        delta
      );
    }
  });

  return (
    <group position={[0, 3.25, 0]}>
      {/* Servo Pan Base */}
      <group ref={panGroup}>
        <mesh position={[0, 0.1, 0]} castShadow>
          <boxGeometry args={[0.3, 0.2, 0.3]}/>
          <meshStandardMaterial color="#111"/>
        </mesh>
        
        {/* Servo Tilt Bracket & Platform */}
        <group ref={tiltGroup} position={[0, 0.2, 0]}>
          <mesh position={[0, 0.1, 0]} castShadow>
            <boxGeometry args={[0.2, 0.2, 0.2]}/>
            <meshStandardMaterial color="#222"/>
          </mesh>
          
          {/* Flat White Rounded Square Platform */}
          <RoundedBox args={[2.4, 0.08, 2.4]} radius={0.03} position={[0, 0.24, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#f8fafc" roughness={0.2} metalness={0.1} />
          </RoundedBox>
        </group>
      </group>
    </group>
  );
}

function SmartBinHardware({ activeCategory }: { activeCategory: string }) {
  return (
    <group position={[0, -1.2, 0]}>
      {/* 4 Colored Bins */}
      {categories.map((cat, idx) => {
        const radius = 2.6; // Push bins further outward to fit the larger bins
        const px = Math.sin(cat.angle) * radius;
        const pz = Math.cos(cat.angle) * radius;
        return (
          <HollowBin 
            key={idx} 
            position={[px, 0, pz]} // Bins rest at ground level (y=0)
            color={cat.color} 
            rotationY={cat.angle}
            label={cat.label}
          />
        );
      })}

      {/* Central Stand Pillar */}
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.35, 2.9, 0.35]}/>
        <meshStandardMaterial color="#27272a"/>
      </mesh>
      
      {/* 4 Diagonal Tripod Legs */}
      {[Math.PI/4, 3*Math.PI/4, -Math.PI/4, -3*Math.PI/4].map((rot, i) => (
        <group key={i} rotation={[0, rot, 0]}>
          {/* Legs touch ground at y=0 and lean onto the pillar */}
          <mesh position={[0, 1.0, 0.85]} rotation={[-Math.PI / 6, 0, 0]} castShadow>
            <boxGeometry args={[0.25, 2.4, 0.25]}/>
            <meshStandardMaterial color="#27272a"/>
          </mesh>
        </group>
      ))}

      {/* Tilting Sorting Platform */}
      <HardwarePlatform activeCategory={activeCategory} />
    </group>
  );
}

export default function Simulation3D({ activeCategory }: { activeCategory: string }) {
  return (
    <Canvas shadows camera={{ position: [7, 10, 11], fov: 45 }} className="w-full h-full outline-none cursor-grab active:cursor-grabbing">
      <ambientLight intensity={0.5} />
      <spotLight position={[5, 18, 8]} angle={0.5} penumbra={1} intensity={2.5} castShadow shadow-mapSize={1024} />
      <pointLight position={[-8, 8, -8]} intensity={0.6} color="#ffffff" />
      
      <SmartBinHardware activeCategory={activeCategory} />
      
      <ContactShadows position={[0, -1.2, 0]} opacity={0.6} scale={20} blur={2.5} far={4} color="#000000" />
      <Environment preset="city" />
      <OrbitControls 
        enableZoom={true} 
        enablePan={false} 
        maxPolarAngle={Math.PI / 2 + 0.1} 
        minPolarAngle={0.1} 
        autoRotate={!activeCategory}
        autoRotateSpeed={0.5}
        makeDefault
      />
    </Canvas>
  );
}
