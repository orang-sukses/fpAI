"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import { Camera, Image as ImageIcon, UploadCloud, Activity, Zap, RefreshCw, Layers, X, Box, AlertTriangle, Ban } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Simulation3D from '../components/Simulation3D';

export default function Home() {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [annotatedImage, setAnnotatedImage] = useState<string | null>(null);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cameraMode, setCameraMode] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const capture = useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        setImageSrc(imageSrc);
        processImage(imageSrc);
      }
    }
  }, [webcamRef]);

  // Real-time camera processing loop
  useEffect(() => {
    let isActive = true;

    const processFrame = async () => {
      if (!isActive || !cameraMode || !webcamRef.current) return;
      
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        await processImage(imageSrc, undefined, true);
      }
      
      // Delay before next frame (e.g., 500ms) to prevent overwhelming the server
      setTimeout(() => {
        if (isActive) {
          processFrame();
        }
      }, 500); 
    };

    if (cameraMode) {
      setTimeout(processFrame, 1000); // Give webcam 1s to initialize
    }

    return () => {
      isActive = false;
    };
  }, [cameraMode]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImageSrc(result);
        setCameraMode(false);
        processImage(result, file);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async (base64Image: string, fileObj?: File, isSilent = false) => {
    if (!isSilent) {
      setIsProcessing(true);
      setPredictions([]);
      setAnnotatedImage(null);
      setErrorMessage(null);
    }
    try {
      let formData = new FormData();
      if (fileObj) {
        formData.append("file", fileObj);
      } else {
        // Convert base64 to blob
        const res = await fetch(base64Image);
        const blob = await res.blob();
        formData.append("file", blob, "capture.jpg");
      }

      // Gunakan window.location.hostname agar bisa diakses dari HP (192.168.x.x)
      const backendUrl = `http://${window.location.hostname}:8000/predict`;
      const response = await axios.post(backendUrl, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      if (response.data.error) {
        console.error(response.data.error);
        setErrorMessage(response.data.error);
      } else {
        setErrorMessage(null);
        setPredictions(response.data.predictions);
        setAnnotatedImage("data:image/jpeg;base64," + response.data.image_base64);
      }
    } catch (error) {
      console.error("Error classifying image:", error);
      setErrorMessage("Koneksi ke server AI terputus atau server sedang offline.");
    } finally {
      if (!isSilent) setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-white font-sans overflow-x-hidden selection:bg-emerald-500/30">
      {/* Dynamic Background */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-emerald-600/20 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-blue-600/20 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:24px_24px]" />
      </div>

      <main className="relative z-10 container mx-auto px-6 py-12 flex flex-col items-center max-w-6xl">
        <header className="mb-16 text-center">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center justify-center space-x-3 mb-6 bg-white/5 border border-white/10 px-6 py-2.5 rounded-full backdrop-blur-md"
          >
            <Activity className="w-5 h-5 text-emerald-400" />
            <span className="font-semibold tracking-wide text-sm text-emerald-100">KomposIn AI Vision</span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-7xl font-extrabold tracking-tight mb-6 bg-gradient-to-br from-white via-emerald-100 to-emerald-400/50 bg-clip-text text-transparent"
          >
            Smart Waste<br/>Classification
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-lg text-neutral-400 max-w-2xl mx-auto font-medium"
          >
            Powered by advanced YOLO segmentation. Identify and categorize waste in real-time to build a cleaner future.
          </motion.p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
          {/* Left Column: Input */}
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col gap-6"
          >
            <div className="p-1 rounded-3xl bg-gradient-to-b from-white/10 to-transparent shadow-2xl">
              <div className="bg-neutral-900/80 backdrop-blur-xl rounded-[23px] overflow-hidden border border-white/5 relative flex flex-col h-[400px]">
                
                {cameraMode ? (
                  <Webcam
                    audio={false}
                    ref={webcamRef}
                    screenshotFormat="image/jpeg"
                    className="w-full h-full object-cover"
                  />
                ) : imageSrc ? (
                  <img src={imageSrc} alt="Captured" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-neutral-500 gap-4">
                    <Layers className="w-16 h-16 opacity-20" />
                    <p>Select input method below</p>
                  </div>
                )}

                {/* Overlay Controls */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex space-x-4 bg-black/60 backdrop-blur-lg p-2 rounded-full border border-white/10">
                  <button
                    onClick={() => { setCameraMode(true); setImageSrc(null); setAnnotatedImage(null); setPredictions([]); }}
                    className={`p-3 rounded-full transition-all ${cameraMode ? 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.4)]' : 'hover:bg-white/10 text-neutral-300'}`}
                    title="Use Camera"
                  >
                    <Camera className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className={`p-3 rounded-full transition-all ${!cameraMode && imageSrc ? 'bg-blue-500 text-white shadow-[0_0_20px_rgba(59,130,246,0.4)]' : 'hover:bg-white/10 text-neutral-300'}`}
                    title="Upload Photo"
                  >
                    <ImageIcon className="w-5 h-5" />
                  </button>
                  {cameraMode && (
                    <div className="px-6 py-2 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center gap-2 border border-emerald-500/50">
                    </div>
                  )}
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                  accept="image/*"
                />
              </div>
            </div>
          </motion.div>

          {/* Right Column: Output */}
          <motion.div 
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col gap-6"
          >
            <div className="p-1 rounded-3xl bg-gradient-to-b from-white/10 to-transparent shadow-2xl h-full">
              <div className="bg-neutral-900/80 backdrop-blur-xl rounded-[23px] p-6 border border-white/5 h-full flex flex-col">
                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  Analysis Result
                </h3>

                {isProcessing ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-6">
                    <div className="relative w-20 h-20">
                      <div className="absolute inset-0 border-t-2 border-emerald-500 rounded-full animate-spin"></div>
                      <div className="absolute inset-2 border-r-2 border-blue-500 rounded-full animate-spin duration-700"></div>
                      <div className="absolute inset-4 border-b-2 border-white rounded-full animate-spin duration-1000"></div>
                    </div>
                    <p className="text-emerald-400 animate-pulse font-mono tracking-widest text-sm">ANALYZING PIXELS...</p>
                  </div>
                ) : errorMessage ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
                    <div className="p-4 bg-red-500/10 rounded-full border border-red-500/20">
                      <AlertTriangle className="w-10 h-10 text-red-500" />
                    </div>
                    <h4 className="text-lg font-bold text-red-400">Terjadi Kesalahan</h4>
                    <p className="text-sm text-red-300/80 max-w-xs">{errorMessage}</p>
                    <button 
                      onClick={() => setErrorMessage(null)} 
                      className="mt-4 px-4 py-2 bg-white/5 hover:bg-white/10 rounded-full text-xs font-mono transition-colors"
                    >
                      Tutup Pesan
                    </button>
                  </div>
                ) : annotatedImage ? (
                  <div className="flex flex-col h-full gap-6">
                    <div 
                      className="relative rounded-xl overflow-hidden border border-white/10 group cursor-pointer shrink-0"
                      onClick={() => setIsModalOpen(true)}
                    >
                      <img src={annotatedImage} alt="Annotated" className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar min-h-0">
                      <AnimatePresence>
                        {predictions.length > 0 ? predictions.map((pred, idx) => (
                          <motion.div
                            key={idx}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col gap-2 hover:bg-white/10 transition-colors"
                          >
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="text-lg font-bold capitalize" style={{ color: pred.color }}>
                                  {pred.class_name.replace(/_/g, ' ')}
                                </h4>
                                <span className="text-xs font-mono text-neutral-400">
                                  {pred.category}
                                </span>
                              </div>
                              <div className="bg-black/40 px-3 py-1 rounded-full border border-white/5 flex items-center gap-2">
                                <Activity className="w-3 h-3 text-emerald-400" />
                                <span className="text-sm font-mono text-emerald-400">{(pred.confidence * 100).toFixed(1)}%</span>
                              </div>
                            </div>
                            <p className="text-sm text-neutral-300 border-t border-white/10 pt-2 mt-1">
                              {pred.description}
                            </p>
                          </motion.div>
                        )) : (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-5 flex flex-col items-center text-center gap-2 my-auto"
                          >
                            <div className="p-1">
                              <Ban className="w-6 h-6 text-red-500" strokeWidth={2.5} />
                            </div>
                            <h4 className="text-yellow-500 font-bold">Objek Tidak Dikenali</h4>
                            <p className="text-xs text-yellow-200/70 mb-2">
                              AI tidak mendeteksi sampah pada gambar ini/terdapat error dalam pengenalan sampah.
                            </p>
                            <ul className="text-xs text-neutral-400 text-left list-disc pl-4 space-y-1">
                              <li>Pastikan objek berada di tengah.</li>
                              <li>Periksa pencahayaan (tidak terlalu gelap/silau).</li>
                              <li>Singkirkan benda lain yang mengganggu.</li>
                            </ul>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center text-neutral-600 gap-4">
                    <UploadCloud className="w-12 h-12 opacity-50" />
                    <p className="text-sm text-center max-w-[200px]">Awaiting image input for deep neural analysis.</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* 3D Simulation Section */}
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="w-full mt-8 lg:mt-12 p-1 rounded-3xl bg-gradient-to-b from-white/10 to-transparent shadow-2xl h-[400px] lg:h-[600px]"
        >
          <div className="bg-neutral-900/80 backdrop-blur-xl rounded-[23px] p-6 border border-white/5 h-full flex flex-col relative overflow-hidden">
             <div className="z-10 bg-neutral-900/60 backdrop-blur-md rounded-2xl p-4 mb-6 border border-white/5 inline-block">
               <h3 className="text-xl font-bold mb-2 flex items-center gap-2">
                 <Box className="w-5 h-5 text-blue-400" />
                 Smart Bin 3D Simulation
               </h3>
               <p className="text-sm text-neutral-400 max-w-2xl">
                 Servo mechanism automatically routes waste into the correct compartment based on AI classification.
               </p>
             </div>
             <div className="flex-1 w-full relative min-h-0">
                <Simulation3D activeCategory={predictions[0]?.category || ''} />
             </div>
          </div>
        </motion.div>
      </main>

      {/* Fullscreen Image Modal */}
      <AnimatePresence>
        {isModalOpen && annotatedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-6 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative max-w-full max-h-full"
              onClick={(e) => e.stopPropagation()} // Prevent close when clicking the image
            >
              <button 
                className="absolute -top-12 right-0 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white backdrop-blur-md transition-colors"
                onClick={() => setIsModalOpen(false)}
              >
                <X className="w-6 h-6" />
              </button>
              <img
                src={annotatedImage}
                alt="Annotated Fullscreen"
                className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl border border-white/20 object-contain bg-black"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255,255,255,0.02); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
      `}} />
    </div>
  );
}
