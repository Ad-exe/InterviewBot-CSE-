/**
 * useFaceAnalysis — Real-time facial expression analysis using face-api.js.
 * Loads TinyFaceDetector + FaceExpressionNet from CDN.
 * Returns expression data + interview coaching suggestions every 1.5 seconds.
 */
import { useState, useEffect, useRef, useCallback } from 'react';

// CDN URL for face-api.js model weights
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights';

/* ── Expression → coaching map ────────────────────────────── */
const EXPRESSION_MAP = {
  happy: {
    label: 'Confident & Positive',
    icon: '😊',
    color: 'good',
    bodyTip: null,
    faceTip: 'Great energy! Your positive expression creates an excellent impression.',
  },
  neutral: {
    label: 'Composed',
    icon: '😐',
    color: 'neutral',
    bodyTip: 'Try to add a natural smile — it makes you appear more approachable and confident.',
    faceTip: 'Good composure. A slight smile will make you appear warmer.',
  },
  surprised: {
    label: 'Attentive',
    icon: '😲',
    color: 'neutral',
    bodyTip: 'Try to maintain a calmer expression to project confidence.',
    faceTip: 'You look very engaged! Try to calm your expression slightly.',
  },
  fearful: {
    label: 'Nervous',
    icon: '😰',
    color: 'warning',
    bodyTip: 'Take a slow, deep breath. Pause, then speak deliberately — confidence comes with control.',
    faceTip: 'You appear nervous. Slow down, breathe deeply, and speak with intention.',
  },
  sad: {
    label: 'Downcast',
    icon: '😔',
    color: 'warning',
    bodyTip: 'Lift your chin, sit up straight, and project positive energy.',
    faceTip: 'Your expression looks downcast. Raise your chin and maintain a positive demeanor.',
  },
  angry: {
    label: 'Tense',
    icon: '😠',
    color: 'bad',
    bodyTip: 'Relax your jaw and shoulders. Take a breath and soften your facial muscles.',
    faceTip: 'You appear tense. Relax your facial muscles — interviewers respond well to calm candidates.',
  },
  disgusted: {
    label: 'Uncomfortable',
    icon: '😒',
    color: 'bad',
    bodyTip: 'Maintain a neutral or slightly positive expression throughout.',
    faceTip: 'Your expression suggests discomfort. Try to maintain a composed, professional look.',
  },
};

/* ── Landmark-based coaching ─────────────────────────────── */
function getLandmarkCoaching(landmarks, videoEl) {
  if (!landmarks || !videoEl) return null;
  const tips = [];
  const positions = landmarks.positions;
  const videoW = videoEl.videoWidth || 640;
  const videoH = videoEl.videoHeight || 480;

  // Face centre
  const xs = positions.map(p => p.x);
  const ys = positions.map(p => p.y);
  const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
  const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
  const faceW = Math.max(...xs) - Math.min(...xs);

  // Too far from camera
  if (faceW < videoW * 0.2) {
    tips.push({ type: 'warning', msg: 'Move closer to the camera so your face is clearly visible.' });
  }

  // Face not centred — looking away
  const devX = Math.abs(centerX - videoW / 2) / videoW;
  if (devX > 0.20) {
    tips.push({ type: 'warning', msg: 'Maintain eye contact — look directly into the camera.' });
  }

  // Head tilt check using eye positions
  if (positions.length >= 36) {
    const leftEye  = positions[36];
    const rightEye = positions[45];
    const slope = Math.abs(rightEye.y - leftEye.y) / Math.abs(rightEye.x - leftEye.x + 0.01);
    if (slope > 0.15) {
      tips.push({ type: 'info', msg: 'Keep your head level — avoid tilting to the side.' });
    }
  }

  // Too high / too low in frame
  if (centerY < videoH * 0.25) {
    tips.push({ type: 'info', msg: 'Adjust your camera or seating so your face is centred in the frame.' });
  }

  return tips.length > 0 ? tips[0] : null;
}

/* ── Score label ─────────────────────────────────────────── */
function getConfidenceLabel(score) {
  if (score >= 0.75) return { label: 'High', color: 'text-success-600' };
  if (score >= 0.45) return { label: 'Moderate', color: 'text-warning-600' };
  return { label: 'Low', color: 'text-danger-600' };
}

/* ── Main hook ───────────────────────────────────────────── */
export function useFaceAnalysis({ videoRef, canvasRef, enabled = true }) {
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [faceDetected, setFaceDetected] = useState(false);
  const intervalRef = useRef(null);
  const loadedRef = useRef(false);

  // Load models once
  useEffect(() => {
    if (!enabled || loadedRef.current) return;
    loadedRef.current = true;

    const load = async () => {
      try {
        const faceapi = await import('face-api.js');
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
          faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri(MODEL_URL),
        ]);
        setModelsLoaded(true);
      } catch (err) {
        console.error('Failed to load face-api models:', err);
        setLoadError('Could not load face analysis models. Check your internet connection.');
      }
    };

    load();
  }, [enabled]);

  // Run analysis interval
  const startAnalysis = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(async () => {
      if (!videoRef.current || !modelsLoaded) return;
      const video = videoRef.current;
      if (video.readyState < 2) return;

      try {
        const faceapi = await import('face-api.js');
        const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.4 });

        const detections = await faceapi
          .detectAllFaces(video, options)
          .withFaceLandmarks(true)
          .withFaceExpressions();

        if (!detections || detections.length === 0) {
          setFaceDetected(false);
          setAnalysis(null);

          // Draw canvas overlay (clear)
          if (canvasRef?.current) {
            const ctx = canvasRef.current.getContext('2d');
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          }
          return;
        }

        setFaceDetected(true);
        const det = detections[0];
        const { expressions, landmarks } = det;

        // Dominant expression
        const sorted = Object.entries(expressions).sort(([, a], [, b]) => b - a);
        const [emotion, score] = sorted[0];
        const expressionData = EXPRESSION_MAP[emotion] || EXPRESSION_MAP.neutral;

        // Eye contact (gaze) — use landmark positions
        const landmarkTip = getLandmarkCoaching(landmarks, video);

        // Draw bounding box on canvas
        if (canvasRef?.current) {
          const canvas = canvasRef.current;
          const displaySize = { width: video.clientWidth, height: video.clientHeight };
          faceapi.matchDimensions(canvas, displaySize);
          const resized = faceapi.resizeResults(detections, displaySize);

          const ctx = canvas.getContext('2d');
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Draw subtle corner-based detection box
          resized.forEach(d => {
            const { x, y, width, height } = d.detection.box;
            const cornerLen = 18;
            const radius = 6;
            const color = expressionData.color === 'good' ? '#3A8F5A'
                        : expressionData.color === 'warning' ? '#C49030'
                        : expressionData.color === 'bad' ? '#C0474A'
                        : '#918A7E';

            ctx.strokeStyle = color;
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';

            // Top-left
            ctx.beginPath(); ctx.moveTo(x + cornerLen, y + radius); ctx.lineTo(x + radius, y + radius); ctx.quadraticCurveTo(x, y, x + radius, y); ctx.lineTo(x + cornerLen, y); ctx.stroke();
            // Top-right
            ctx.beginPath(); ctx.moveTo(x + width - cornerLen, y); ctx.lineTo(x + width - radius, y); ctx.quadraticCurveTo(x + width, y, x + width, y + radius); ctx.lineTo(x + width, y + cornerLen); ctx.stroke();
            // Bottom-left
            ctx.beginPath(); ctx.moveTo(x, y + height - cornerLen); ctx.lineTo(x, y + height - radius); ctx.quadraticCurveTo(x, y + height, x + radius, y + height); ctx.lineTo(x + cornerLen, y + height); ctx.stroke();
            // Bottom-right
            ctx.beginPath(); ctx.moveTo(x + width - cornerLen, y + height); ctx.lineTo(x + width - radius, y + height); ctx.quadraticCurveTo(x + width, y + height, x + width, y + height - radius); ctx.lineTo(x + width, y + height - cornerLen); ctx.stroke();

            // Confidence label
            ctx.fillStyle = color;
            ctx.font = '11px Inter, sans-serif';
            ctx.fillText(`${expressionData.icon} ${expressionData.label}`, x + 4, y - 6);
          });
        }

        const confidenceInfo = getConfidenceLabel(score);

        setAnalysis({
          emotion,
          score,
          ...expressionData,
          confidenceInfo,
          landmarkTip,
          allExpressions: expressions,
          suggestions: [
            expressionData.faceTip && { level: expressionData.color === 'good' ? 'good' : 'info', text: expressionData.faceTip },
            expressionData.bodyTip && { level: 'tip', text: expressionData.bodyTip },
            landmarkTip && { level: landmarkTip.type, text: landmarkTip.msg },
          ].filter(Boolean),
        });
      } catch (err) {
        // silent fail on single frame error
      }
    }, 1500);
  }, [modelsLoaded, videoRef, canvasRef]);

  useEffect(() => {
    if (modelsLoaded && enabled) {
      startAnalysis();
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [modelsLoaded, enabled, startAnalysis]);

  const stopAnalysis = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setAnalysis(null);
    setFaceDetected(false);
  }, []);

  return { analysis, faceDetected, modelsLoaded, loadError, stopAnalysis };
}
