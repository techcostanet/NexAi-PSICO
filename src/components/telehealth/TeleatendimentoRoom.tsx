import React, { useEffect, useMemo, useRef, useState } from 'react';
import Peer, { MediaConnection } from 'peerjs';
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  Copy,
  Check,
  MessageCircle,
  PhoneOff,
  UserCheck,
  Radio,
} from 'lucide-react';
import { SpecialtyUIConfig } from '../../config/specialtyConfig';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { useToast } from '../../context/ToastContext';

interface TeleatendimentoRoomProps {
  pacienteNome?: string;
  pacienteTelefone?: string;
  profissionalNome: string;
  specialtyConfig: SpecialtyUIConfig;
  onRemoteStreamChange: (stream: MediaStream | null) => void;
  onClose: () => void;
}

export const TeleatendimentoRoom: React.FC<TeleatendimentoRoomProps> = ({
  pacienteNome,
  pacienteTelefone,
  profissionalNome,
  specialtyConfig,
  onRemoteStreamChange,
  onClose,
}) => {
  const { showToast } = useToast();
  const roomId = useMemo(
    () => `nexai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    []
  );

  const [statusSala, setStatusSala] = useState<'iniciando' | 'aguardando' | 'conectado' | 'erro'>('iniciando');
  const [micAtivo, setMicAtivo] = useState(true);
  const [camAtiva, setCamAtiva] = useState(true);
  const [linkCopiado, setLinkCopiado] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerRef = useRef<Peer | null>(null);
  const activeCallRef = useRef<MediaConnection | null>(null);

  const inviteUrl = useMemo(() => {
    const params = new URLSearchParams({
      sala: roomId,
      prof: profissionalNome,
      esp: specialtyConfig.nomePlano,
    });
    if (pacienteNome) params.set('pac', pacienteNome);
    return `${window.location.origin}/tele?${params.toString()}`;
  }, [roomId, profissionalNome, specialtyConfig.nomePlano, pacienteNome]);

  useEffect(() => {
    let mounted = true;

    const setupRoom = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 } },
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });

        if (!mounted) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        const peer = new Peer(roomId, {
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' },
            ],
          },
        });
        peerRef.current = peer;

        peer.on('open', () => {
          if (mounted) setStatusSala('aguardando');
        });

        peer.on('call', (call) => {
          activeCallRef.current = call;
          call.answer(stream);

          call.on('stream', (remoteStream) => {
            if (!mounted) return;
            if (remoteVideoRef.current) {
              remoteVideoRef.current.srcObject = remoteStream;
            }
            setStatusSala('conectado');
            onRemoteStreamChange(remoteStream);
            showToast(
              `${specialtyConfig.termoAtendidoSingular} conectado`,
              'Áudio e vídeo da chamada integrados ao Copiloto.',
              'success'
            );
          });

          call.on('close', () => {
            if (!mounted) return;
            setStatusSala('aguardando');
            onRemoteStreamChange(null);
            if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
          });
        });

        peer.on('error', (err) => {
          console.error('Erro WebRTC na sala:', err);
          if (mounted) {
            setStatusSala('erro');
          }
        });
      } catch (err) {
        console.error('Erro ao iniciar câmera e microfone:', err);
        if (mounted) {
          setStatusSala('erro');
          showToast(
            'Câmera ou microfone bloqueado',
            'Libere as permissões no navegador para iniciar a sala de vídeo.',
            'warning'
          );
        }
      }
    };

    setupRoom();

    return () => {
      mounted = false;
      onRemoteStreamChange(null);
      if (activeCallRef.current) {
        activeCallRef.current.close();
      }
      if (peerRef.current) {
        peerRef.current.destroy();
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [roomId]);

  const toggleMic = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micAtivo;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setMicAtivo(next);
  };

  const toggleCamera = () => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camAtiva;
    stream.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setCamAtiva(next);
  };

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(inviteUrl);
    setLinkCopiado(true);
    setTimeout(() => setLinkCopiado(false), 2000);
    showToast('Link copiado', 'Envie ao atendido para ele entrar direto pelo navegador.', 'info');
  };

  const handleSendWhatsApp = () => {
    const cleanPhone = (pacienteTelefone || '').replace(/\D/g, '');
    const phoneWithCountry = cleanPhone.startsWith('55') ? cleanPhone : cleanPhone ? `55${cleanPhone}` : '';
    const msg = encodeURIComponent(
      `Olá${pacienteNome ? `, ${pacienteNome.split(' ')[0]}` : ''}! Este é o link da nossa sala segura de teleatendimento com ${profissionalNome}: ${inviteUrl}`
    );
    const url = phoneWithCountry
      ? `https://wa.me/${phoneWithCountry}?text=${msg}`
      : `https://wa.me/?text=${msg}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-slate-950 text-white overflow-hidden shadow-lg">
      {/* Barra Superior */}
      <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Radio className={`w-4 h-4 ${statusSala === 'conectado' ? 'text-emerald-400 animate-pulse' : 'text-cyan-400'}`} />
          <span className="text-xs font-bold">Sala de Teleatendimento Integrada</span>
          <Badge variant={statusSala === 'conectado' ? 'success' : statusSala === 'erro' ? 'danger' : 'info'} size="sm">
            {statusSala === 'conectado'
              ? 'Em Chamada'
              : statusSala === 'aguardando'
              ? `Aguardando ${specialtyConfig.termoAtendidoSingular}`
              : statusSala === 'erro'
              ? 'Verifique Permissões'
              : 'Abrindo Sala'}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleCopyInvite}
            leftIcon={linkCopiado ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            className="border-slate-700 text-slate-200 hover:bg-slate-800 text-[11px] h-7"
          >
            {linkCopiado ? 'Copiado' : 'Copiar Convite'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleSendWhatsApp}
            leftIcon={<MessageCircle className="w-3.5 h-3.5 text-emerald-400" />}
            className="border-emerald-700/60 text-emerald-300 hover:bg-emerald-950/60 text-[11px] h-7"
          >
            WhatsApp
          </Button>
        </div>
      </div>

      {/* Área de Vídeo */}
      <div className="relative aspect-video max-h-[300px] w-full bg-slate-900 flex items-center justify-center">
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className={`w-full h-full object-cover ${statusSala === 'conectado' ? 'block' : 'hidden'}`}
        />

        {statusSala !== 'conectado' && (
          <div className="text-center px-6 space-y-2">
            <UserCheck className="w-10 h-10 text-slate-500 mx-auto" />
            <p className="text-xs font-semibold text-slate-200">
              {statusSala === 'erro'
                ? 'Não foi possível acessar câmera e microfone nesta janela.'
                : `Compartilhe o link acima com ${pacienteNome || specialtyConfig.termoAtendidoSingular} para iniciar o vídeo`}
            </p>
            <p className="text-[11px] text-slate-400">
              Quando entrar pelo celular ou computador, a voz conectará automaticamente ao Copiloto de Atendimento.
            </p>
          </div>
        )}

        {/* Câmera local do Profissional (PiP) */}
        <div className="absolute bottom-3 right-3 w-28 sm:w-36 aspect-video rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-950 shadow-xl">
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          <span className="absolute bottom-1 left-1.5 text-[9px] font-bold bg-black/60 px-1.5 py-0.5 rounded text-white">
            Você
          </span>
        </div>
      </div>

      {/* Controles da Chamada */}
      <div className="px-4 py-2.5 bg-slate-900 border-t border-slate-800 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={toggleMic}
          title={micAtivo ? 'Silenciar microfone' : 'Ativar microfone'}
          className={`p-2.5 rounded-full transition ${
            micAtivo ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-rose-600 text-white'
          }`}
        >
          {micAtivo ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={toggleCamera}
          title={camAtiva ? 'Desligar câmera' : 'Ligar câmera'}
          className={`p-2.5 rounded-full transition ${
            camAtiva ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-rose-600 text-white'
          }`}
        >
          {camAtiva ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Encerrar sala de vídeo"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition"
        >
          <PhoneOff className="w-4 h-4" />
          <span>Encerrar Vídeo</span>
        </button>
      </div>
    </div>
  );
};
