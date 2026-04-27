import React, { useEffect, useRef, useCallback } from 'react';
import { usePresenceStore, OnlineUser } from '../lib/store';

interface ConstellationNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  user: OnlineUser;
  radius: number;
  pulsePhase: number;
}

interface ConstellationMapProps {
  className?: string;
}

export default function ConstellationMap({ className = '' }: ConstellationMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const nodesRef = useRef<ConstellationNode[]>([]);
  const animFrameRef = useRef<number>(0);
  const { onlineUsers } = usePresenceStore();

  // Build nodes from online users
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const users = Array.from(onlineUsers.values()).filter((u) => u.isOnline);
    const existing = new Map(nodesRef.current.map((n) => [n.user.userId, n]));

    nodesRef.current = users.map((user) => {
      const prev = existing.get(user.userId);
      if (prev) return { ...prev, user };
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        user,
        radius: 6 + Math.random() * 4,
        pulsePhase: Math.random() * Math.PI * 2,
      };
    });
  }, [onlineUsers]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = document.documentElement.classList.contains('dark');
    const bgColor = isDark ? '#0f0f1a' : '#FAF9F6';
    const lineColor = isDark ? 'rgba(244,203,102,0.12)' : 'rgba(244,203,102,0.25)';
    const nodeColor = '#F4CB66';
    const glowColor = isDark ? 'rgba(244,203,102,0.6)' : 'rgba(244,203,102,0.8)';

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw star field (static dots)
    if (isDark) {
      for (let i = 0; i < 80; i++) {
        const sx = (i * 137.5) % canvas.width;
        const sy = (i * 97.3) % canvas.height;
        const sr = 0.5 + (i % 3) * 0.5;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${0.1 + (i % 5) * 0.05})`;
        ctx.fill();
      }
    }

    const nodes = nodesRef.current;
    const t = Date.now() / 1000;

    // Update positions
    nodes.forEach((node) => {
      node.x += node.vx;
      node.y += node.vy;
      if (node.x < node.radius || node.x > canvas.width - node.radius) node.vx *= -1;
      if (node.y < node.radius || node.y > canvas.height - node.radius) node.vy *= -1;
      node.x = Math.max(node.radius, Math.min(canvas.width - node.radius, node.x));
      node.y = Math.max(node.radius, Math.min(canvas.height - node.radius, node.y));
    });

    // Draw connections
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[i]!.x - nodes[j]!.x;
        const dy = nodes[i]!.y - nodes[j]!.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 180) {
          const alpha = (1 - dist / 180) * 0.5;
          ctx.beginPath();
          ctx.moveTo(nodes[i]!.x, nodes[i]!.y);
          ctx.lineTo(nodes[j]!.x, nodes[j]!.y);
          ctx.strokeStyle = lineColor.replace('0.12', String(alpha * 0.12)).replace('0.25', String(alpha * 0.25));
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
    }

    // Draw nodes
    nodes.forEach((node) => {
      const pulse = Math.sin(t * 2 + node.pulsePhase) * 0.3 + 0.7;
      const r = node.radius * pulse;

      // Outer glow
      const gradient = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, r * 4);
      gradient.addColorStop(0, glowColor);
      gradient.addColorStop(1, 'transparent');
      ctx.beginPath();
      ctx.arc(node.x, node.y, r * 4, 0, Math.PI * 2);
      ctx.fillStyle = gradient;
      ctx.fill();

      // Core node
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fillStyle = nodeColor;
      ctx.fill();

      // Label
      ctx.font = '11px Inter, sans-serif';
      ctx.fillStyle = isDark ? 'rgba(240,237,232,0.85)' : 'rgba(30,30,30,0.85)';
      ctx.textAlign = 'center';
      ctx.fillText(node.user.codeName, node.x, node.y + r + 14);
    });

    animFrameRef.current = requestAnimationFrame(draw);
  }, []);

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [draw]);

  // Resize handler
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-full ${className}`}
      style={{ display: 'block' }}
    />
  );
}
