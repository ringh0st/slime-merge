import { useEffect, useRef } from 'react';
import { DEMO_H, DEMO_W } from '../howtoScenes.js';
import { MAX_JAR_DPR } from '../game/engine.js';

/**
 * A little jar that plays one scene of the "How to play" demo on a loop. With reduced motion it shows the scene's
 * last moment, still.
 */
export default function DemoJar({ scene }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_JAR_DPR);
    canvas.width = DEMO_W * dpr;
    canvas.height = DEMO_H * dpr;
    const ctx = canvas.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    const start = performance.now();
    const paint = (now) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, DEMO_W, DEMO_H);
      scene.draw(ctx, still ? scene.length - 1 : (now - start) % scene.length);
      if (!still) frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [scene]);
  return <canvas ref={ref} className="demo-jar" style={{ width: DEMO_W, height: DEMO_H }} aria-hidden="true" />;
}
