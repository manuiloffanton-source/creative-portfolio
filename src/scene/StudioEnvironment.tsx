import { Environment, Lightformer } from '@react-three/drei';

export function StudioEnvironment() {
  return (
    <>
      <color attach="background" args={['#000000']} />
      <fog attach="fog" args={['#000000', 9.5, 19.0]} />

      <ambientLight intensity={0.95} color="#ffffff" />

      <directionalLight
        position={[-5.5, 2.0, 2.8]}
        intensity={1.65}
        color="#f0f5ff"
      />

      <directionalLight
        position={[5.5, 1.6, 1.8]}
        intensity={0.85}
        color="#a6e4ff"
      />

      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#f4f7ff"
          position={[-5, 2.4, 2.5]}
          scale={[6, 1.4, 1]}
          target={[0, -1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color="#b8e8ff"
          position={[5, 1.8, 1.5]}
          scale={[5, 1.2, 1]}
          target={[0, -1, 0]}
        />
      </Environment>
    </>
  );
}
