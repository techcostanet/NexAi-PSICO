import React, { useEffect, useMemo, useRef, useState } from 'react';
import Peer, { MediaConnection } from 'peerjs';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AppLogo } from '../ui/AppLogo';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export const PatientTeleconsultationPage: React.FC = () => {
  const query = useMemo(() => new URLSearchParams(window.location.search), []);
  const roomId = query.get('sala') || '';
  const profNome = query.get('prof') || 'Profissional Responsável';
  const especialidade = query.get('esp') || 'Saúde Mental';
  const pacNome = query.get('pac') || '';

  const [estado, setEstado] = useState<'aguardando_entrada' | 'conectando' | 'conectado' | 'encerrado' | 'erro'>('aguardando_entrada');
  const [erroMsg, setErroMsg] = useState<string>('');
  const [micAtivo, setMicAtivo] = useState(true);
  const [camAtiva, setCamAtiva] = useState(true);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const callRef = useRef<MediaConnection | null>(null);

  const cleanup = () => {
    if (callRef.current) callRef.current.close();
    if (peerRef.current) peerRef.current.destroy();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
    }
  };

  useEffect(() => {
    return () => cleanup();
  }, []);

  const handleJoinCall = async () => {
    if (!roomId) {
      setEstado('erro');
      setErroMsg('Link de atendimento inválido ou incompleto.');
      return;
    }

    setEstado('conectando');
    setErroMsg('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      const peer = new Peer({
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      });
      peerRef.current = peer;

      peer.on('open', () => {
        const call = peer.call(roomId, stream);
        callRef.current = call;

        call.on('stream', (remoteStream) => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = remoteStream;
          }
          setEstado('conectado');
        });

        call.on('close', () => {
          setEstado('encerrado');
          cleanup();
        });

        call.on('error', () => {
          setEstado('erro');
          setErroMsg('Não foi possível estabelecer a chamada. Verifique se o profissional abriu a sala.');
        });
      });

      peer.on('error', () => {
        setEstado('erro');
        setErroMsg('Sala ainda não disponível ou conexão instável. Tente novamente em instantes.');
      });
    } catch {
      setEstado('erro');
      setErroMsg('Autorize câmera e microfone no navegador para entrar no teleatendimento.');
    }
  };

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micAtivo;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setMicAtivo(next);
  };

  const toggleCam = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camAtiva;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamAtiva(next);
  };

  const handleHangup = () => {
    cleanup();
    setEstado('encerrado');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-3">
        <AppLogo size="sm" showText={true} showVersionBelow={false} subtitle={especialidade} />
        <Badge variant="success" dot>
          Teleatendimento Seguro
        </Badge>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 flex flex-col justify-center gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs text-slate-400">Profissional em atendimento</p>
            <h1 className="text-base font-bold text-white">{profNome}</h1>
          </div>
          {pacNome && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 bg-slate-800 px-3 py-1 rounded-full">
              <User className="w-3.5 h-3.5 text-cyan-400" />
              {pacNome}
            </span>
          )}
        </div>

        <div className="relative aspect-video sm:aspect-[16/10] w-full rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl flex items-center justify-center">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`w-full h-full object-cover ${estado === 'conectado' ? 'block' : 'hidden'}`}
          />

          {estado !== 'conectado' && (
            <div className="text-center p-6 max-w-md space-y-4">
              {estado === 'encerrado' ? (
                <>
                  <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto" />
                  <h2 className="text-lg font-bold text-white">Teleatendimento Encerrado</h2>
                  <p className="text-xs text-slate-400">
                    Obrigado por participar. Você já pode fechar esta janela com segurança.
                  </p>
                </>
              ) : (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center mx-auto">
                    <Video className="w-7 h-7" />
                  </div>
                  <h2 className="text-lg font-bold text-white">
                    {estado === 'conectando' ? 'Conectando à sala...' : 'Sala Pronta para Iniciar'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {erroMsg ||
                      'Toque no botão abaixo e autorize câmera e microfone para falar com o profissional.'}
                  </p>
                  {estado !== 'conectando' && (
                    <Button
                      type="button"
                      size="lg"
                      onClick={handleJoinCall}
                      leftIcon={<PhoneCall className="w-5 h-5" />}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-lg"
                    >
                      Entrar no Teleatendimento
                    </Button>
                  )}
                </>
              )}
            </div>
          )}

          {/* Prévia da câmera local */}
          <div
            className={`absolute bottom-3 right-3 w-24 sm:w-36 aspect-video rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-950 shadow-xl ${
              estado === 'conectando' || estado === 'conectado' ? 'block' : 'hidden'
            }`}
          >
            <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            <span className="absolute bottom-1 left-1.5 text-[9px] font-bold bg-black/60 px-1.5 py-0.5 rounded text-white">
              Você
            </span>
          </div>
        </div>

        {(estado === 'conectando' || estado === 'conectado') && (
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={toggleMic}
              className={`p-3.5 rounded-full ${micAtivo ? 'bg-slate-800 text-white' : 'bg-rose-600 text-white'}`}
              title={micAtivo ? 'Silenciar' : 'Ativar som'}
            >
              {micAtivo ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={toggleCam}
              className={`p-3.5 rounded-full ${camAtiva ? 'bg-slate-800 text-white' : 'bg-rose-600 text-white'}`}
              title={camAtiva ? 'Desligar câmera' : 'Ligar câmera'}
            >
              {camAtiva ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={handleHangup}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Sair</span>
            </button>
          </div>
        )}
      </main>

      <footer className="px-4 py-3 text-center text-[11px] text-slate-500 border-t border-slate-900">
        Conexão ponto a ponto criptografada via navegador
      </footer>
    </div>
  );
};
