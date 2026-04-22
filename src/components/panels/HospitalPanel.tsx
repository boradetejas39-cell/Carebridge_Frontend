import { useState, useEffect, useMemo, useRef } from "react";
import { 
  User as UserInjured, 
  Inbox, 
  Hospital as HospitalIcon, 
  History, 
  Bell, 
  Crown, 
  Phone, 
  User as UserMd, 
  Info, 
  Layers, 
  FileText as FileContract, 
  PlusCircle, 
  Pencil, 
  Trash2, 
  Save, 
  CheckCircle, 
  ShieldAlert, 
  ArrowRight, 
  Send, 
  Clock, 
  CheckCircle2, 
  Stethoscope,
  X,
  XCircle,
  PhoneOff,
  IndianRupee,
  LogOut,
  Mail,
  Volume2,
  VolumeX,
  BellRing,
  LayoutDashboard,
  Users,
  Activity,
  TrendingUp,
  BarChart3,
  Globe,
  Building,
  Award,
  ShieldCheck,
  Camera,
  CheckSquare,
  Square,
  ChevronRight,
  ExternalLink,
  MoreHorizontal,
  Save as SaveIcon,
  Image as ImageIcon,
  Upload,
  Hash,
  AlertCircle,
  Plus,
  Trash2 as TrashIcon,
  Star,
  MapPin,
  ChevronLeft,
  PenBox,
  LayoutDashboard as LayoutIcon,
  Sun,
  Moon,
  Home,
  Menu,
  Download,
  Filter
} from "lucide-react";
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import ConfirmationModal from "../../components/ui/ConfirmationModal";
import { formatISTDate, formatISTTime, useLiveClock } from "../../utils/dateUtils";
import { firebaseService } from "../../services/apiService";
import { db, auth } from "../../firebase";
import { GoogleGenAI, Modality } from "@google/genai";

interface HospitalPanelProps {
  user: any;
  onLogout: () => void;
}

export default function HospitalPanel({ user, onLogout }: HospitalPanelProps) {
  const currentTime = useLiveClock();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('hospital_dark_mode');
    return saved !== null ? JSON.parse(saved) : false;
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [clinics, setClinics] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning' | 'info';
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
    type: 'warning'
  });
  const [hospDetails, setHospDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedReferral, setSelectedReferral] = useState<any>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [messageForm, setMessageForm] = useState({
    recipient_id: "",
    recipient_role: "clinic",
    content: ""
  });

  const unreadCount = useMemo(() => {
    return messages.filter(m => m.receiverId === user.id && !m.isRead).length;
  }, [messages, user.id]);

  const markMessagesAsRead = async () => {
    const unreadMessages = messages.filter(m => m.receiverId === user.id && !m.isRead);
    if (unreadMessages.length === 0) return;

    try {
      const promises = unreadMessages.map(m => 
        firebaseService.updateDocument('messages', m.id, { isRead: true })
      );
      await Promise.all(promises);
    } catch (err) {
      console.error("Error marking messages as read:", err);
    }
  };

  useEffect(() => {
    if (activeTab === "inbox") {
      markMessagesAsRead();
    }
  }, [activeTab]);

  // Profile Edit State
  const [profileForm, setProfileForm] = useState({
    name: "",
    city: "",
    helpline: "",
    contact_no: "",
    address: "",
    email: "",
    website: "",
    category: "Multi-Specialty Hospital",
    departments: [] as string[],
    schemes: [] as string[],
    bedsICU: 0,
    bedsGeneral: 0,
    bedsVentilator: 0,
    ambulanceContact: "",
    ambulanceStatus: "available" as "available" | "busy",
    emergencyContact: "",
    admissionNotes: "",
    webinarLink: "",
    specialists: [] as { name: string, qualification: string, department: string, timing: string, contact: string }[],
    hours: {
      Monday: { open: "00:00", close: "23:59", closed: false },
      Tuesday: { open: "00:00", close: "23:59", closed: false },
      Wednesday: { open: "00:00", close: "23:59", closed: false },
      Thursday: { open: "00:00", close: "23:59", closed: false },
      Friday: { open: "00:00", close: "23:59", closed: false },
      Saturday: { open: "00:00", close: "23:59", closed: false },
      Sunday: { open: "00:00", close: "23:59", closed: false },
    },
    gallery: [] as string[]
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [newDept, setNewDept] = useState("");
  const [newScheme, setNewScheme] = useState("");
  const [newDoctor, setNewDoctor] = useState({ name: "", qualification: "", department: "", timing: "", contact: "" });

  // History Filter State
  const [historySearch, setHistorySearch] = useState("");
  const [referralView, setReferralView] = useState("history"); // "history" or "discharged"
  const [historyDateFrom, setHistoryDateFrom] = useState("");
  const [historyDateTo, setHistoryDateTo] = useState("");
  
  // Alarm State
  const [alarmEnabled, setAlarmEnabled] = useState(() => {
    const saved = localStorage.getItem('hospital_alarm_enabled');
    return saved !== null ? JSON.parse(saved) : true;
  });
  const [isRinging, setIsRinging] = useState(false);
  const isRingingRef = useRef(false);
  const setIsRingingWithRef = (val: boolean) => {
    setIsRinging(val);
    isRingingRef.current = val;
  };
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const audioUnlockedRef = useRef(false);
  const setAudioUnlockedWithRef = (val: boolean) => {
    setAudioUnlocked(val);
    audioUnlockedRef.current = val;
  };
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceNoteRef = useRef<string | null>(null);
  const knownReferralIds = useRef<Set<string>>(new Set());
  const isFirstLoad = useRef(true);
  const [newReferralToast, setNewReferralToast] = useState<{show: boolean, name: string} | null>(null);

  // Helper to add WAV header to raw PCM data from Gemini TTS
  const addWavHeader = (base64Pcm: string, sampleRate: number = 24000) => {
    const binaryString = window.atob(base64Pcm);
    const len = binaryString.length;
    const buffer = new ArrayBuffer(44 + len);
    const view = new DataView(buffer);

    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + len, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); // Byte rate
    view.setUint16(32, 2, true); // Block align
    view.setUint16(34, 16, true); // Bits per sample
    writeString(36, 'data');
    view.setUint32(40, len, true);

    const pcmView = new Uint8Array(buffer, 44);
    for (let i = 0; i < len; i++) {
      pcmView[i] = binaryString.charCodeAt(i);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  };

  // Initialize Gemini for TTS
  const generateVoiceNote = async (patientName?: string) => {
    try {
      // If we have a generic one and no patient name, return it
      if (!patientName && voiceNoteRef.current) return voiceNoteRef.current;

      const apiKey = (typeof process !== 'undefined' ? process.env.GEMINI_API_KEY || process.env.API_KEY : null) || 
                    (window as any).process?.env?.GEMINI_API_KEY || 
                    (window as any).process?.env?.API_KEY || 
                    (import.meta as any).env?.VITE_GEMINI_API_KEY;
      if (!apiKey) {
        console.warn("[Alarm Debug] GEMINI_API_KEY not found. Skipping voice note generation.");
        return null;
      }

      const ai = new GoogleGenAI({ apiKey });
      const prompt = patientName 
        ? `New patient referral for ${patientName}, please check.` 
        : 'New patient referral for you, please check.';

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
      const base64Audio = part?.inlineData?.data;
      const mimeType = part?.inlineData?.mimeType;

      if (base64Audio) {
        console.log("[Alarm Debug] Voice note generated successfully. Mime:", mimeType);
        let audioUrl = "";
        // If it's raw PCM (often the case with this model), we add a WAV header
        // IMPORTANT: If it's already audio/wav, don't add another header
        if (!mimeType || mimeType.includes('pcm')) {
          audioUrl = addWavHeader(base64Audio, 24000);
        } else {
          audioUrl = `data:${mimeType};base64,${base64Audio}`;
        }

        if (!patientName) {
          voiceNoteRef.current = audioUrl;
        }
        return audioUrl;
      }
    } catch (err) {
      console.error("Error generating voice note:", err);
    }
    return null;
  };

  useEffect(() => {
    localStorage.setItem('hospital_dark_mode', JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('hospital_alarm_enabled', JSON.stringify(alarmEnabled));
  }, [alarmEnabled]);

  const stopAlarm = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsRingingWithRef(false);
    setNewReferralToast(null);
  };

  useEffect(() => {
    const handleFirstInteraction = () => {
      if (audioUnlocked) return;
      console.log("[Alarm Debug] First interaction detected. Unlocking audio...");
      
      if (!audioRef.current) {
        audioRef.current = new Audio();
        audioRef.current.loop = true;
        
        audioRef.current.onerror = () => {
          if (audioRef.current) {
            const error = audioRef.current.error;
            console.error("[Alarm Debug] Audio error code (unlock):", error?.code);
            console.error("[Alarm Debug] Audio error message (unlock):", error?.message);
          }
        };
      }

      // Try to unlock audio context with a silent sound
      // This is a tiny silent WAV file
      const silentWav = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAA==";
      audioRef.current.src = silentWav;
      audioRef.current.volume = 0.01; // Very quiet
      audioRef.current.load();
      
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.then(() => {
          console.log("[Alarm Debug] Audio context unlocked successfully.");
          setAudioUnlockedWithRef(true);
          
          if (isRingingRef.current) {
            playAlarm();
          } else {
            // Pre-generate voice note after unlock
            generateVoiceNote();
          }
          
          setTimeout(() => {
            if (audioRef.current && !isRingingRef.current) {
              audioRef.current.pause();
              audioRef.current.currentTime = 0;
              audioRef.current.volume = 1.0;
            }
          }, 200);
        }).catch(err => {
          console.warn("[Alarm Debug] Audio unlock failed:", err);
        });
      }
      
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
      window.removeEventListener('mousedown', handleFirstInteraction);
    };
    window.addEventListener('click', handleFirstInteraction);
    window.addEventListener('touchstart', handleFirstInteraction);
    window.addEventListener('mousedown', handleFirstInteraction);
    return () => {
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
      window.removeEventListener('mousedown', handleFirstInteraction);
    };
  }, [audioUnlocked, isRinging]);

  const playAlarm = async (patientName?: string, forceUnlock: boolean = false) => {
    console.log("[Alarm Debug] playAlarm called. Enabled:", alarmEnabled, "Patient:", patientName, "Is Ringing:", isRingingRef.current, "Unlocked:", audioUnlockedRef.current);
    if (!alarmEnabled) return;
    
    if (patientName) {
      setNewReferralToast({ show: true, name: patientName });
    }

    setIsRingingWithRef(true);

    // If not unlocked, we can't play yet, but we've set isRinging=true 
    // which will show the "Tap to Enable Audio" button if needed
    if (!audioUnlockedRef.current && !forceUnlock) {
      console.warn("[Alarm Debug] playAlarm called but audio not unlocked yet.");
      return;
    }

    try {
      const voiceNote = await generateVoiceNote(patientName);
      
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      
      // Reset onended and other properties
      audioRef.current.onended = null;
      audioRef.current.loop = false;

      audioRef.current.onerror = () => {
        if (audioRef.current) {
          const error = audioRef.current.error;
          console.error("[Alarm Debug] Audio error code:", error?.code);
          console.error("[Alarm Debug] Audio error message:", error?.message);
        }
      };

      if (voiceNote) {
        console.log("[Alarm Debug] Using voice note source.");
        audioRef.current.src = voiceNote;
        audioRef.current.loop = false;
        
        audioRef.current.onended = () => {
          if (isRingingRef.current && audioRef.current) {
            // Use a slightly more reliable beep URL or a data URI if needed
            audioRef.current.src = "https://www.soundjay.com/buttons/beep-01a.mp3";
            audioRef.current.loop = true;
            audioRef.current.onended = null;
            audioRef.current.play().catch(e => {
              console.error("[Alarm Debug] Beep play failed, trying fallback beep:", e);
              // Fallback to a different beep if the first one fails
              if (audioRef.current) {
                audioRef.current.src = "https://actions.google.com/sounds/v1/alarms/beep_short.ogg";
                audioRef.current.play().catch(e2 => console.error("[Alarm Debug] Fallback beep failed:", e2));
              }
            });
          }
        };
      } else {
        console.log("[Alarm Debug] Using fallback alarm sound source.");
        audioRef.current.src = "https://www.soundjay.com/buttons/beep-01a.mp3";
        audioRef.current.loop = true;
        audioRef.current.onended = () => {
          if (isRingingRef.current && audioRef.current) {
            audioRef.current.play().catch(e => {
              console.error("[Alarm Debug] Fallback beep failed, trying another:", e);
              if (audioRef.current) {
                audioRef.current.src = "https://actions.google.com/sounds/v1/alarms/beep_short.ogg";
                audioRef.current.play();
              }
            });
          }
        };
      }
      
      audioRef.current.volume = 1.0;
      audioRef.current.load();
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          console.error("[Alarm Debug] Playback failed (likely browser block even after unlock):", err);
          // If it fails here, something is wrong with the unlock or the source
          if (err.name === 'NotAllowedError') {
            setAudioUnlockedWithRef(false);
          }
        });
      }
    } catch (err) {
      console.error("[Alarm Debug] Critical error in playAlarm:", err);
    }
  };

  useEffect(() => {
    if (!user?.id) return;

    setLoading(true);

    // Subscribe to Referrals
    const unsubReferrals = firebaseService.subscribeToCollection(
      'referrals',
      (data) => {
        console.log("[Referral Debug] Snapshot received. Count:", data.length);
        const sorted = [...data].sort((a, b) => {
          const getTime = (val: any) => {
            if (!val) return Date.now();
            if (val.seconds) return val.seconds * 1000;
            if (val instanceof Date) return val.getTime();
            return 0;
          };
          return getTime(b.createdAt) - getTime(a.createdAt);
        });
        
        // Check for ANY pending referrals
        const pendingReferrals = data.filter(r => r.status === 'pending');
        const currentIds = new Set(data.map(r => r.id));
        
        console.log("[Referral Debug] Pending Count:", pendingReferrals.length, "First Load:", isFirstLoad.current);
        
        if (pendingReferrals.length > 0) {
          // If there are pending referrals, we should potentially ring
          // But we only want to trigger the "New Referral" toast for truly new ones
          const newIds = [...currentIds].filter(id => !knownReferralIds.current.has(id));
          const trulyNewPending = data.filter(r => newIds.includes(r.id) && r.status === 'pending');
          
          if (!isFirstLoad.current && trulyNewPending.length > 0) {
            console.log("[Referral Debug] Truly new pending referral found. Triggering alarm for:", trulyNewPending[0].patientName);
            playAlarm(trulyNewPending[0].patientName);
          } else if (isRingingRef.current === false && pendingReferrals.length > 0) {
            console.log("[Referral Debug] Existing pending referrals found. Triggering alarm for:", pendingReferrals[0].patientName);
            // If it's not ringing but we have pending ones, start the voice note
            // This handles the "persistent" requirement
            playAlarm(pendingReferrals[0].patientName);
          }
        } else {
          // No pending referrals, stop the alarm
          if (isRingingRef.current) {
            stopAlarm();
          }
        }
        
        // Update known IDs and mark first load as complete
        knownReferralIds.current = currentIds;
        isFirstLoad.current = false;
        
        setReferrals(sorted);
        setLoading(false);
      },
      [{ field: 'hospitalId', operator: '==', value: String(user.id) }]
    );

    // Subscribe to Messages
    const unsubMessages = firebaseService.subscribeToCollection(
      'messages',
      (data) => {
        // Filter messages where user is sender or receiver
        const userMessages = data.filter(m => m.senderId === String(user.id) || m.receiverId === String(user.id));
        setMessages(userMessages.sort((a, b) => {
          const dateA = a.createdAt?.seconds || 0;
          const dateB = b.createdAt?.seconds || 0;
          return dateB - dateA;
        }));
      }
    );

    // Subscribe to Clinics
    const unsubClinics = firebaseService.subscribeToCollection(
      'users',
      (data) => {
        setClinics(data.filter(u => u.role === 'clinic' && u.status === 'active'));
      }
    );

    // Subscribe to Hospital Details
    const unsubHospDetails = firebaseService.subscribeToCollection(
      'hospital_details',
      (data) => {
        if (data.length > 0) {
          const details = data[0];
          setHospDetails(details);
          
          // Update profile form with latest data
          setProfileForm({
            name: user.name || "",
            city: user.city || "",
            helpline: details.helpline || "",
            contact_no: details.contact_no || "",
            address: details.address || "",
            email: details.email || "",
            website: details.website || "",
            category: details.category || "Multi-Specialty Hospital",
            departments: Array.isArray(details.departments) ? details.departments : (typeof details.departments === 'string' ? details.departments.split(',').map((s: string) => s.trim()) : []),
            schemes: Array.isArray(details.schemes) ? details.schemes : (typeof details.schemes === 'string' ? details.schemes.split(',').map((s: string) => s.trim()) : []),
            bedsICU: details.bedsICU || 0,
            bedsGeneral: details.bedsGeneral || 0,
            bedsVentilator: details.bedsVentilator || 0,
            ambulanceContact: details.ambulanceContact || "",
            ambulanceStatus: details.ambulanceStatus || "available",
            emergencyContact: details.emergencyContact || "",
            admissionNotes: details.admissionNotes || "",
            webinarLink: details.webinarLink || "",
            specialists: Array.isArray(details.specialists) ? details.specialists : [],
            hours: details.hours || {
              Monday: { open: "00:00", close: "23:59", closed: false },
              Tuesday: { open: "00:00", close: "23:59", closed: false },
              Wednesday: { open: "00:00", close: "23:59", closed: false },
              Thursday: { open: "00:00", close: "23:59", closed: false },
              Friday: { open: "00:00", close: "23:59", closed: false },
              Saturday: { open: "00:00", close: "23:59", closed: false },
              Sunday: { open: "00:00", close: "23:59", closed: false },
            },
            gallery: details.gallery || []
          });
        }
      },
      [{ field: 'userId', operator: '==', value: String(user.id) }]
    );

    // Subscribe to Doctors
    const unsubDoctors = firebaseService.subscribeToCollection(
      'doctors',
      (data) => {
        setDoctors(data);
      },
      [{ field: 'hospitalId', operator: '==', value: String(user.id) }]
    );

    return () => {
      unsubReferrals();
      unsubMessages();
      unsubClinics();
      unsubHospDetails();
      unsubDoctors();
    };
  }, [user?.id]);

  const filteredReferrals = useMemo(() => {
    return referrals.filter(ref => {
      const searchMatch = !historySearch || 
        (String(ref.patientName || "")).toLowerCase().includes(String(historySearch || "").toLowerCase()) ||
        (String(ref.clinicName || "")).toLowerCase().includes(String(historySearch || "").toLowerCase()) ||
        (String(ref.status || "")).toLowerCase().includes(String(historySearch || "").toLowerCase());
      
      const createdAt = ref.createdAt?.toDate ? ref.createdAt.toDate() : new Date(ref.createdAt || 0);
      const dischargedAt = ref.dischargedAt?.toDate ? ref.dischargedAt.toDate() : (ref.dischargedAt ? new Date(ref.dischargedAt) : null);
      
      const fromMatch = !historyDateFrom || createdAt >= new Date(historyDateFrom) || (dischargedAt && dischargedAt >= new Date(historyDateFrom));
      const toMatch = !historyDateTo || createdAt <= new Date(historyDateTo + "T23:59:59") || (dischargedAt && dischargedAt <= new Date(historyDateTo + "T23:59:59"));
      
      return searchMatch && fromMatch && toMatch;
    });
  }, [referrals, historySearch, historyDateFrom, historyDateTo]);

  const handleProfileSave = async () => {
    try {
      const detailsData = {
        helpline: profileForm.helpline,
        contact_no: profileForm.contact_no,
        address: profileForm.address,
        email: profileForm.email,
        website: profileForm.website,
        category: profileForm.category,
        departments: profileForm.departments,
        schemes: profileForm.schemes,
        bedsICU: Number(profileForm.bedsICU),
        bedsGeneral: Number(profileForm.bedsGeneral),
        bedsVentilator: Number(profileForm.bedsVentilator),
        ambulanceContact: profileForm.ambulanceContact,
        ambulanceStatus: profileForm.ambulanceStatus,
        emergencyContact: profileForm.emergencyContact,
        admissionNotes: profileForm.admissionNotes,
        webinarLink: profileForm.webinarLink,
        specialists: profileForm.specialists,
        hours: profileForm.hours,
        userId: String(user.id)
      };

      if (hospDetails?.id) {
        await firebaseService.updateDocument('hospital_details', hospDetails.id, detailsData);
      } else {
        await firebaseService.addDocument('hospital_details', detailsData);
      }

      // Also update user name and city if changed
      await firebaseService.updateDocument('users', String(user.id), {
        name: profileForm.name,
        city: profileForm.city
      });

      // Update local storage to keep session in sync
      const updatedUser = { ...user, name: profileForm.name, city: profileForm.city };
      localStorage.setItem('user', JSON.stringify(updatedUser));

      alert("Profile updated successfully!");
    } catch (err) {
      console.error("Error saving profile:", err);
      alert("Error saving profile");
    }
  };

  const handleAddDoctor = async () => {
    if (!newDoctor.name || !newDoctor.qualification) return;
    try {
      await firebaseService.addDocument('doctors', {
        hospitalId: user.id,
        ...newDoctor
      });
      setNewDoctor({ name: "", qualification: "", department: "", timing: "", contact: "" });
    } catch (err) {
      alert("Error adding doctor");
    }
  };

  const handleDeleteDoctor = async (id: string) => {
    try {
      await firebaseService.deleteDocument('doctors', id);
    } catch (err) {
      alert("Error deleting doctor");
    }
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    const statusLabels: Record<string, string> = {
      'admitted': 'Admit Patient',
      'not_willing': 'Mark as Not Willing',
      'not_reachable': 'Mark as Not Reachable'
    };

    setConfirmModal({
      isOpen: true,
      title: `${statusLabels[status] || 'Update Status'}?`,
      message: `Are you sure you want to update this patient's status to ${status.replace('_', ' ')}? This action will be recorded in the history.`,
      type: status === 'admitted' ? 'info' : 'warning',
      onConfirm: async () => {
        try {
          console.log(`[Hospital] Updating referral ${id} status to ${status}`);
          const updateData: any = { status };
          if (status === 'admitted') {
            updateData.admittedAt = new Date();
          }
          if (status === 'discharged') {
            updateData.dischargedAt = new Date();
          }
          await firebaseService.updateDocument('referrals', id, updateData);
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          console.error("Error updating status:", err);
          alert("Error updating status");
        }
      }
    });
  };

  const handleDischarge = async (referral: any) => {
    setConfirmModal({
      isOpen: true,
      title: "Discharge Patient?",
      message: `Are you sure you want to discharge ${referral.patientName}? This will notify the referring clinic.`,
      type: 'info',
      onConfirm: async () => {
        try {
          const dischargeDate = new Date();
          const admissionDate = referral.admittedAt?.toDate ? referral.admittedAt.toDate() : (referral.admittedAt ? new Date(referral.admittedAt) : new Date());
          
          await firebaseService.updateDocument('referrals', referral.id, { 
            status: 'discharged',
            dischargedAt: dischargeDate
          });

          // Send notification to clinic
          const content = `Patient Discharged: ${referral.patientName}\nAdmission Date: ${formatISTDate(admissionDate)}\nDischarge Date: ${formatISTDate(dischargeDate)}`;
          
          await firebaseService.addDocument('messages', {
            senderId: user.id,
            senderName: user.name,
            senderRole: user.role,
            receiverId: referral.clinicId,
            receiverName: referral.clinicName || "Clinic Partner",
            receiverRole: "clinic",
            content: content,
            isRead: false,
            createdAt: new Date()
          });

          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          console.error("Error discharging patient:", err);
          alert("Error discharging patient");
        }
      }
    });
  };

  const handleMessageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageForm.content) return;
    try {
      const recipientName = messageForm.recipient_id === "admin" ? "Carebridge+ Admin" : clinics.find(c => String(c.id) === messageForm.recipient_id)?.name || "Unknown";
      await firebaseService.addDocument('messages', {
        senderId: user.id,
        senderName: user.name,
        senderRole: user.role,
        receiverId: messageForm.recipient_id === "admin" ? "admin" : messageForm.recipient_id,
        receiverName: recipientName,
        receiverRole: messageForm.recipient_id === "admin" ? "admin" : "clinic",
        content: messageForm.content,
        isRead: false
      });
      setMessageForm({ ...messageForm, content: "" });
    } catch (err) {
      alert("Error sending message");
    }
  };

  const handleReply = (msg: any) => {
    setMessageForm({
      recipient_id: msg.senderId,
      recipient_role: msg.senderRole || "clinic",
      content: ""
    });
    const formElement = document.getElementById("message-form");
    if (formElement) formElement.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDeleteMessage = async (msgId: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Message",
      message: "Are you sure you want to delete this message? This action cannot be undone.",
      type: 'danger',
      onConfirm: async () => {
        try {
          await firebaseService.deleteDocument('messages', msgId);
          setConfirmModal({ ...confirmModal, isOpen: false });
        } catch (error) {
          console.error("Error deleting message:", error);
          alert("Failed to delete message. Please try again.");
        }
      }
    });
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-[#001219] text-white' : 'bg-[#F5F7FA] text-gray-900'} flex flex-col lg:flex-row lg:pb-0 relative overflow-hidden`}>
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className={`absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full ${darkMode ? 'bg-blue-500/10' : 'bg-blue-500/5'} blur-[120px]`} />
        <div className={`absolute top-[20%] -right-[10%] w-[35%] h-[35%] rounded-full ${darkMode ? 'bg-orange-500/10' : 'bg-orange-500/5'} blur-[120px]`} />
        <div className={`absolute -bottom-[10%] left-[20%] w-[40%] h-[40%] rounded-full ${darkMode ? 'bg-green-500/10' : 'bg-green-500/5'} blur-[120px]`} />
      </div>

      {/* New Referral Toast */}
      <AnimatePresence>
        {newReferralToast?.show && (
          <motion.div
            key="new-referral-toast"
            initial={{ opacity: 0, y: -100, x: '-50%' }}
            animate={{ opacity: 1, y: 20, x: '-50%' }}
            exit={{ opacity: 0, y: -100, x: '-50%' }}
            className="fixed top-0 left-1/2 z-[100] w-[90%] max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border-2 border-red-500 p-4 flex items-center gap-4"
          >
            <div className="bg-red-100 p-3 rounded-full text-red-600 animate-pulse">
              <BellRing size={24} />
            </div>
            <div className="flex-1">
              <h3 className="text-red-600 font-black text-lg">New Patient Referral!</h3>
              <p className="text-gray-600 dark:text-gray-300 font-bold text-sm">Patient: {newReferralToast.name}</p>
              {!audioUnlocked && isRinging && (
                <p className="text-red-500 text-[10px] font-bold mt-1 animate-bounce">
                  Tap anywhere to enable sound
                </p>
              )}
            </div>
            <button 
              onClick={stopAlarm}
              className="bg-red-500 text-white px-4 py-2 rounded-xl font-black text-sm shadow-lg hover:bg-red-600 transition-colors"
            >
              STOP ALARM
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 lg:relative lg:translate-x-0 z-50 w-64 transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${darkMode ? 'bg-[#001219] border-r border-white/10' : 'bg-white border-r border-gray-100'} overflow-y-auto no-scrollbar`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex flex-col items-center mb-8 shrink-0">
            <div className="w-24 h-24 rounded-full bg-[#00796b] flex items-center justify-center mb-3 shadow-lg border-4 border-white overflow-hidden">
              <HospitalIcon size={48} className="text-white" />
            </div>
            <h2 className="text-white font-bold text-center text-sm bg-[#00796b] px-3 py-1 rounded-full shadow-sm max-w-full truncate">
              {user.name}
            </h2>
            <p className={`text-[10px] font-bold uppercase tracking-widest mt-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              Hospital Panel
            </p>
          </div>

          <nav className="space-y-1 flex-1 overflow-y-auto no-scrollbar pr-1 py-2">
            {[
              { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
              { id: "referrals", icon: PlusCircle, label: "New Referral" },
              { id: "admit", icon: Activity, label: "Admit Patient" },
              { id: "history", icon: History, label: "Referral History" },
              { id: "discharge", icon: LogOut, label: "Discharge" },
              { id: "profile", icon: HospitalIcon, label: "Profile" },
              { id: "inbox", icon: Inbox, label: "Inbox" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setIsSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all ${
                  activeTab === item.id 
                    ? "bg-linear-to-r from-[#005f73] to-[#0a9396] text-white shadow-md" 
                    : `${darkMode ? 'text-gray-400 hover:bg-white/5' : 'text-gray-500 hover:bg-gray-50'}`
                }`}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            ))}
            <button
              onClick={onLogout}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all mt-4 ${darkMode ? 'text-red-400 hover:bg-red-400/10' : 'text-red-500 hover:bg-red-50'}`}
            >
              <LogOut size={18} />
              Logout
            </button>
          </nav>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 h-20 transition-all duration-300 bg-linear-to-r from-[#005f73] to-[#0a9396] shadow-lg">
          <div className="h-full px-4 lg:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 lg:gap-4 shrink-0">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className={`lg:hidden p-2 rounded-xl transition-all active:scale-95 ${
                isSidebarOpen 
                  ? "bg-white text-[#005f73] shadow-lg" 
                  : "bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Menu size={20} />
            </button>
            <div className="block">
              <h1 className="text-xl lg:text-3xl font-black flex items-center gap-0 leading-none">
                <span className="text-[#ee9b00]">Care</span>
                <span className="text-white">bridge</span>
                <span className="text-[#ee9b00]">+</span>
              </h1>
              <p className="text-[#ee9b00] text-[8px] lg:text-xs font-extrabold uppercase tracking-widest mt-0.5">
                Hospital Dashboard
              </p>
            </div>
          </div>

          {/* Middle Section: Helpline & Time */}
          <div className="flex flex-col items-center justify-center flex-1 text-center px-1">
            <p className="text-[9px] lg:text-xs font-black uppercase tracking-widest text-white/90">
              Helpline: <span className="text-[#ee9b00]">9022066914</span>
            </p>
            <p className="text-[8px] lg:text-[10px] font-bold text-white/70">
              {formatISTDate(currentTime)} | {formatISTTime(currentTime)}
            </p>
          </div>

          {/* Right Section: Hospital Info & Notification */}
          <div className="flex items-center gap-2 lg:gap-4 shrink-0">
            <div className="hidden sm:flex flex-col items-end text-right">
              <p className="text-xs font-black text-white leading-none truncate max-w-[120px] lg:max-w-[200px]">
                {user.name}
              </p>
              <p className="text-[10px] font-bold text-[#ee9b00] uppercase tracking-wider mt-1">
                {user.city}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/20 border border-white/30 flex items-center justify-center shadow-sm overflow-hidden shrink-0">
              <HospitalIcon size={24} className="text-white" />
            </div>
            
            <div className="flex items-center gap-1.5 border-l border-white/20 pl-2 lg:pl-4">
              <button 
                onClick={() => setDarkMode(!darkMode)}
                className={`p-2 lg:p-2.5 rounded-xl transition-all ${darkMode ? 'bg-white/10 text-yellow-400' : 'bg-white/10 text-white hover:bg-white/20'}`}
              >
                {darkMode ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              
              <button 
                onClick={() => setActiveTab("inbox")}
                className={`p-2 lg:p-2.5 rounded-xl transition-all relative bg-white/10 text-white hover:bg-white/20`}
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#ee9b00] rounded-full border-2 border-[#005f73]"></span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className={`lg:hidden fixed bottom-0 left-0 right-0 h-16 z-50 flex items-center justify-around px-4 border-t transition-colors duration-300 ${darkMode ? 'bg-[#001219] border-white/10' : 'bg-white border-gray-100'}`}>
        {[
          { id: "menu", icon: Menu, label: "Menu" },
          { id: "referrals", icon: PlusCircle, label: "New Referral" },
          { id: "admit", icon: Activity, label: "Admit Patient" },
          { id: "profile", icon: HospitalIcon, label: "Profile" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => {
              if (item.id === 'menu') {
                setIsSidebarOpen(true);
              } else {
                setActiveTab(item.id);
              }
            }}
            className={`flex flex-col items-center gap-1 transition-all ${
              activeTab === item.id ? "text-[#0a9396]" : "text-gray-400"
            }`}
          >
            <motion.div
              whileTap={{ scale: 0.8 }}
              animate={activeTab === item.id ? { y: -4 } : { y: 0 }}
            >
              <item.icon size={22} />
            </motion.div>
            <span className="text-[10px] font-bold">{item.label}</span>
          </button>
        ))}
      </nav>

      {/* Main Content Area */}
      <main className={`flex-1 min-w-0 pt-24 px-4 lg:px-8 transition-colors duration-300 ${darkMode ? 'bg-[#001219]' : 'bg-[#F5F7FA]'} pb-32 lg:pb-10`}>
        {/* Alarm Controls (Floating/Inline) */}
        <div className="flex flex-wrap items-center gap-3 mb-6 bg-white dark:bg-gray-800 p-3 rounded-2xl shadow-sm border border-gray-100 dark:border-white/10">
          <button 
            onClick={() => setAlarmEnabled(!alarmEnabled)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all font-bold text-xs ${alarmEnabled ? 'bg-emerald-50 border-emerald-100 text-emerald-600 dark:bg-emerald-900/20 dark:border-emerald-500/30 dark:text-emerald-400' : 'bg-gray-50 border-gray-100 text-gray-400 dark:bg-white/5 dark:border-white/10'}`}
          >
            {alarmEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            {alarmEnabled ? "Alarm On" : "Alarm Off"}
          </button>
          
          {alarmEnabled && !isRinging && (
            <button 
              onClick={() => playAlarm("Test Patient")}
              className="text-[10px] font-bold text-[#028090] dark:text-[#0a9396] hover:underline"
            >
              Test Alarm
            </button>
          )}

          {isRinging && (
            <div className="flex items-center gap-2">
              {!audioUnlocked && (
                <button 
                  onClick={() => {
                    setAudioUnlockedWithRef(true);
                    playAlarm(undefined, true);
                  }}
                  className="flex items-center gap-2 bg-amber-500 text-white px-4 py-2 rounded-xl font-bold text-xs animate-pulse shadow-lg shadow-amber-500/30"
                >
                  <Volume2 size={16} className="animate-bounce" />
                  Tap to Enable Audio
                </button>
              )}
              <button 
                onClick={stopAlarm}
                className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-xl font-bold text-xs animate-pulse shadow-lg shadow-red-500/30"
              >
                <BellRing size={16} className="animate-bounce" />
                Stop Alarm
              </button>
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "dashboard" && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className={`${darkMode ? 'bg-white/5' : 'bg-white'} p-5 rounded-3xl shadow-sm border ${darkMode ? 'border-white/10' : 'border-gray-100'}`}>
                  <div className={`w-10 h-10 ${darkMode ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-50 text-blue-600'} rounded-2xl flex items-center justify-center mb-3`}>
                    <Users size={20} />
                  </div>
                  <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Total Referrals</p>
                  <h3 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-gray-900'}`}>{referrals.length}</h3>
                </div>
                <div className={`${darkMode ? 'bg-white/5' : 'bg-white'} p-5 rounded-3xl shadow-sm border ${darkMode ? 'border-white/10' : 'border-gray-100'}`}>
                  <div className={`w-10 h-10 ${darkMode ? 'bg-red-500/20 text-red-400' : 'bg-red-50 text-red-600'} rounded-2xl flex items-center justify-center mb-3`}>
                    <Activity size={20} />
                  </div>
                  <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Admitted</p>
                  <h3 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-gray-900'}`}>{referrals.filter(r => r.status === 'admitted').length}</h3>
                </div>
                <div className={`${darkMode ? 'bg-white/5' : 'bg-white'} p-5 rounded-3xl shadow-sm border ${darkMode ? 'border-white/10' : 'border-gray-100'}`}>
                  <div className={`w-10 h-10 ${darkMode ? 'bg-green-500/20 text-green-400' : 'bg-green-50 text-green-600'} rounded-2xl flex items-center justify-center mb-3`}>
                    <CheckCircle size={20} />
                  </div>
                  <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Completed</p>
                  <h3 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-gray-900'}`}>{referrals.filter(r => r.status === 'completed').length}</h3>
                </div>
                <div className={`${darkMode ? 'bg-white/5' : 'bg-white'} p-5 rounded-3xl shadow-sm border ${darkMode ? 'border-white/10' : 'border-gray-100'}`}>
                  <div className={`w-10 h-10 ${darkMode ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-50 text-amber-600'} rounded-2xl flex items-center justify-center mb-3`}>
                    <TrendingUp size={20} />
                  </div>
                  <p className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Conversion</p>
                  <h3 className={`text-2xl font-black ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                    {referrals.length > 0 
                      ? Math.round((referrals.filter(r => ['admitted', 'completed'].includes(r.status)).length / referrals.length) * 100) 
                      : 0}%
                  </h3>
                </div>
              </div>

              <div className={`${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'} p-6 rounded-3xl shadow-sm border`}>
                <h6 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-6 flex items-center gap-2">
                  <BarChart3 size={14} className="text-[#00796b]" /> Referral Performance (3)
                </h6>
                <div className="space-y-4">
                  {Array.from(new Set(referrals.map(r => r.clinicName))).map(clinicName => {
                    const clinicReferrals = referrals.filter(r => r.clinicName === clinicName);
                    const admittedCount = clinicReferrals.filter(r => ['admitted', 'completed'].includes(r.status)).length;
                    const percentage = Math.round((admittedCount / clinicReferrals.length) * 100);
                    
                    return (
                      <div key={clinicName} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className={`text-xs font-black ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>{clinicName || 'Unknown Clinic'}</span>
                          <span className="text-[10px] font-bold text-gray-400">{admittedCount}/{clinicReferrals.length} Admitted</span>
                        </div>
                        <div className={`h-2 ${darkMode ? 'bg-white/5' : 'bg-gray-100'} rounded-full overflow-hidden`}>
                          <div 
                            className="h-full bg-linear-to-r from-[#005f73] to-[#0a9396] rounded-full transition-all duration-1000" 
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className={`${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'} p-6 rounded-3xl shadow-sm border`}>
                <h6 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-6 flex items-center gap-2">
                  <Activity size={14} className="text-red-500" /> Currently Admitted Patients
                </h6>
                <div className="space-y-4">
                  {referrals.filter(r => r.status === 'admitted').length === 0 ? (
                    <p className="text-gray-400 text-xs font-bold text-center py-4 italic">No patients currently admitted.</p>
                  ) : (
                    referrals.filter(r => r.status === 'admitted').map((ref, idx) => (
                      <div key={`${ref.id}-${idx}`} className={`flex items-center justify-between ${darkMode ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-100'} p-4 rounded-2xl border transition-all hover:scale-[1.01]`}>
                        <div className="flex items-center gap-4">
                          <img 
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${ref.patientName}&backgroundColor=${ref.patientGender === 'F' ? 'ffc0cb' : 'b6e3f4'}`} 
                            alt="Patient" 
                            className="w-10 h-10 rounded-full border border-white shadow-sm bg-white"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <h6 className={`font-extrabold text-sm ${darkMode ? 'text-white' : 'text-gray-900'}`}>{ref.patientName}</h6>
                            <p className="text-gray-400 text-[10px] font-bold uppercase">
                              Admitted: {formatISTDate(ref.admittedAt)} • {ref.clinicName}
                            </p>
                          </div>
                        </div>
                        <button 
                          onClick={() => handleDischarge(ref)}
                          className="bg-red-500 text-white px-4 py-2 rounded-xl text-[10px] font-bold shadow-lg shadow-red-500/20 hover:bg-red-600 transition-all flex items-center gap-2 active:scale-95"
                        >
                          <LogOut size={14} /> Discharge
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "admit" && (
            <motion.div
              key="admitted"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h6 className="text-gray-400 font-extrabold text-[10px] uppercase tracking-wider">
                  Currently Admitted Patients
                </h6>
                <div className="bg-[#0a9396] text-white text-[10px] font-black px-3 py-1 rounded-full shadow-sm">
                  {referrals.filter(r => r.status === 'admitted').length} ADMITTED
                </div>
              </div>

              {referrals.filter(r => r.status === 'admitted').map((ref, index) => (
                <div key={`${ref.id}-${index}`} className={`${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'} p-5 rounded-2xl shadow-sm border transition-all hover:shadow-md`}>
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-4">
                      <img 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${ref.patientName}&backgroundColor=${ref.patientGender === 'F' ? 'ffc0cb' : 'b6e3f4'}`} 
                        alt="Patient" 
                        className="w-12 h-12 rounded-full border-2 border-white shadow-sm bg-white"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h6 className={`font-extrabold text-base ${darkMode ? 'text-white' : 'text-gray-900'}`}>{ref.patientName} ({ref.patientAge}Y)</h6>
                        <p className="text-gray-400 text-[10px] font-bold uppercase">
                          Admitted: {formatISTDate(ref.admittedAt)} • {ref.clinicName}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => handleDischarge(ref)}
                        className="bg-red-500 text-white px-6 py-2.5 rounded-xl font-black text-xs shadow-lg shadow-red-500/20 hover:bg-red-600 transition-all flex items-center gap-2 active:scale-95"
                      >
                        <LogOut size={16} /> DISCHARGE
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {referrals.filter(r => r.status === 'admitted').length === 0 && (
                <div className={`text-center py-16 rounded-3xl border-2 border-dashed ${darkMode ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-white'}`}>
                  <p className="text-gray-400 font-bold text-sm">No patients currently admitted.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "referrals" && (
            <motion.div
              key="referrals"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h6 className="text-gray-400 font-extrabold text-[10px] uppercase tracking-wider">
                  Incoming Referrals
                </h6>
                <div className="bg-[#ee9b00] text-white text-[10px] font-black px-3 py-1 rounded-full animate-pulse shadow-sm">
                  {referrals.filter(r => r.status === 'pending').length} WAITING
                </div>
              </div>

              {referrals.filter(r => r.status === 'pending').map((ref, index) => (
                <div key={`${ref.id}-${index}`} className={`${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200'} p-6 rounded-2xl shadow-sm border-l-4 border-red-500 relative overflow-hidden group hover:shadow-md transition-all`}>
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex gap-4">
                      <div className="relative">
                        <div className={`absolute -inset-1 bg-linear-to-r from-[#ee9b00] to-red-500 rounded-full blur-sm opacity-25 group-hover:opacity-50 transition duration-1000`}></div>
                        <img 
                          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${ref.patientName}&backgroundColor=${ref.patientGender === 'F' ? 'ffc0cb' : 'b6e3f4'}`} 
                          alt="Patient" 
                          className="relative w-14 h-14 rounded-full border-2 border-white shadow-md object-cover bg-white cursor-pointer hover:scale-105 transition-transform"
                          referrerPolicy="no-referrer"
                          onClick={() => { setSelectedReferral(ref); setShowDetailModal(true); }}
                        />
                        <div className="absolute -bottom-1 -right-1 bg-white dark:bg-gray-800 rounded-full p-1 shadow-xs border border-gray-100 dark:border-white/10">
                          {ref.patientGender === 'F' ? <span className="text-[10px]">♀️</span> : <span className="text-[10px]">♂️</span>}
                        </div>
                      </div>
                      <div>
                        <h5 className={`text-lg font-extrabold ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                          {ref.patientName} <span className="text-gray-400 font-medium">({ref.patientAge}Y, {ref.patientGender || 'M'})</span>
                        </h5>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <div className={`text-[10px] font-black px-3 py-1 rounded-lg border uppercase ${
                            ref.patientCondition === 'Emergency' 
                              ? 'bg-red-50 text-red-600 border-red-100' 
                              : 'bg-green-50 text-green-600 border-green-100'
                          }`}>
                            {ref.patientCondition || 'Stable'}: {ref.diagnosis}
                          </div>
                          {ref.doctorName && ref.doctorName !== "any" && (
                            <div className="bg-blue-50 dark:bg-blue-900/20 text-[#00796b] dark:text-blue-400 text-[10px] font-black px-3 py-1 rounded-lg border border-blue-100 dark:border-blue-500/30 uppercase">
                              Consult: Dr. {ref.doctorName}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="bg-red-500 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-sm">NEW</span>
                      <p className="text-[9px] font-bold text-gray-400 uppercase">{formatISTDate(ref.createdAt)}</p>
                    </div>
                  </div>

                  <div className={`${darkMode ? 'bg-white/5 border-white/10' : 'bg-gray-50 border-gray-100'} p-4 rounded-xl border mb-4`}>
                    <div className="flex justify-between items-center flex-wrap gap-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-white dark:bg-gray-700 w-10 h-10 rounded-full flex items-center justify-center border border-gray-200 dark:border-white/10 shadow-sm">
                          <UserMd size={20} className="text-[#00796b] dark:text-emerald-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-extrabold text-gray-400 uppercase leading-none mb-1">Referred By</p>
                          <h6 className={`font-extrabold leading-none ${darkMode ? 'text-gray-200' : 'text-gray-900'}`}>{ref.clinicName || 'Clinic Partner'}</h6>
                          <p className="text-gray-400 text-[10px] font-bold mt-1">Carebridge Partner</p>
                        </div>
                      </div>
                      <a href={`tel:${ref.clinicContact || ref.patientPhone}`} className="bg-green-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md hover:bg-green-700 transition-all flex items-center gap-2 active:scale-95">
                        <Phone size={14} /> Call Dr.
                      </a>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button 
                      onClick={() => { setSelectedReferral(ref); setShowDetailModal(true); }}
                      className={`col-span-1 border ${darkMode ? 'border-white/20 text-white hover:bg-white/5' : 'border-[#00796b] text-[#00796b] hover:bg-emerald-50'} py-2.5 rounded-xl font-bold text-[10px] transition-all flex items-center justify-center gap-2`}
                    >
                      <FileContract size={14} /> Details
                    </button>
                    <a href={`tel:${ref.patientPhone}`} className={`col-span-1 border ${darkMode ? 'border-white/20 text-white hover:bg-white/5' : 'border-gray-900 text-gray-900 hover:bg-gray-50'} py-2.5 rounded-xl font-bold text-[10px] transition-all flex items-center justify-center gap-2`}>
                      <Phone size={14} /> Patient
                    </a>
                    <button 
                      onClick={() => handleStatusUpdate(ref.id, 'admitted')}
                      className="col-span-2 sm:col-span-1 bg-linear-to-r from-[#005f73] to-[#0a9396] text-white py-2.5 rounded-xl font-black text-xs shadow-lg shadow-[#00796b]/20 flex items-center justify-center gap-2 active:scale-95 transition-all"
                    >
                      <CheckCircle size={16} /> ADMIT
                    </button>
                    <div className="col-span-2 sm:col-span-1 flex gap-2">
                      <button 
                        onClick={() => handleStatusUpdate(ref.id, 'not_willing')}
                        className={`flex-1 border-2 ${darkMode ? 'border-orange-500/30 text-orange-400 hover:bg-orange-500/10' : 'border-orange-200 text-orange-600 hover:bg-orange-50'} rounded-xl font-black text-[9px] transition-all uppercase`}
                      >
                        Not Willing
                      </button>
                      <button 
                        onClick={() => handleStatusUpdate(ref.id, 'not_reachable')}
                        className={`flex-1 border-2 ${darkMode ? 'border-gray-500/30 text-gray-400 hover:bg-white/5' : 'border-gray-200 text-gray-500 hover:bg-gray-50'} rounded-xl font-black text-[9px] transition-all uppercase`}
                      >
                        Ghosted
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {referrals.filter(r => r.status === 'pending').length === 0 && (
                <div className={`text-center py-16 rounded-3xl border-2 border-dashed ${darkMode ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-white'}`}>
                  <div className="w-16 h-16 bg-gray-50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4">
                    <UserInjured size={32} className="text-gray-300" />
                  </div>
                  <p className="text-gray-400 font-bold text-sm">Waiting for incoming referrals...</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "discharge" && (
            <motion.div
              key="discharge"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between mb-4">
                <h6 className="text-gray-400 font-extrabold text-[10px] uppercase tracking-wider">Discharged Patients History</h6>
                <div className="bg-blue-600 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-sm">
                  {referrals.filter(r => r.status === 'discharged').length} DISCHARGED
                </div>
              </div>
              {referrals.filter(r => r.status === 'discharged').map((ref, index) => (
                <div key={`${ref.id}-${index}`} className={`${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'} p-5 rounded-2xl shadow-sm border transition-all hover:shadow-md`}>
                  <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-4">
                      <img 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${ref.patientName}&backgroundColor=${ref.patientGender === 'F' ? 'ffc0cb' : 'b6e3f4'}`} 
                        alt="Patient" 
                        className="w-12 h-12 rounded-full border-2 border-white shadow-sm bg-white"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h6 className={`font-extrabold text-base ${darkMode ? 'text-white' : 'text-gray-900'}`}>{ref.patientName}</h6>
                        <div className="flex flex-wrap gap-2 mt-1">
                          <p className="text-gray-400 text-[10px] font-bold uppercase">
                            Discharged: {ref.dischargedAt ? formatISTDate(ref.dischargedAt) : 'N/A'}
                          </p>
                          <span className="text-blue-500 text-[10px] font-bold uppercase">₹{ref.fees || '0'} Collected</span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => { setSelectedReferral(ref); setShowDetailModal(true); }}
                      className={`${darkMode ? 'bg-white/5 text-emerald-400 hover:bg-white/10' : 'bg-emerald-50 text-[#00796b] hover:bg-emerald-100'} font-bold text-xs px-4 py-2 rounded-xl transition-all flex items-center gap-2`}
                    >
                      <FileContract size={14} /> View Files
                    </button>
                  </div>
                </div>
              ))}
              {referrals.filter(r => r.status === 'discharged').length === 0 && (
                <div className={`text-center py-16 rounded-3xl border-2 border-dashed ${darkMode ? 'border-white/10 bg-white/5' : 'border-gray-200 bg-white'}`}>
                  <p className="text-gray-400 font-bold text-sm">No discharged patients recorded yet.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "inbox" && (
            <motion.div
              key="inbox"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="space-y-4">
                {messages.map((msg, index) => (
                  <div key={`${msg.id}-${index}`} className={`bg-white p-4 rounded-2xl shadow-sm border-l-4 ${
                    (String(msg.senderName || "")).includes("Admin") ? "border-yellow-500 bg-yellow-50/30" : "border-[#00796b] bg-[#f2fafa]/30"
                  } ${!msg.isRead && msg.receiverId === user.id ? "ring-2 ring-red-500/20" : ""}`}>
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${
                        (String(msg.senderName || "")).includes("Admin") ? "bg-yellow-500 text-white" : "bg-[#00796b] text-white"
                      }`}>
                        {(String(msg.senderName || "")).includes("Admin") ? <ShieldAlert size={20} /> : String(msg.senderName || "??").substring(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-center mb-1">
                          <h6 className="font-extrabold text-gray-900">
                            {msg.senderId === user.id ? `To: ${msg.receiverName || 'Unknown'}` : (msg.senderName || "Unknown")}
                          </h6>
                          <div className="flex items-center gap-3">
                            <span className="text-gray-400 text-[10px]">{formatISTTime(msg.createdAt || msg.created_at)}</span>
                            {msg.senderId !== user.id && (
                              <button 
                                onClick={() => handleReply(msg)}
                                className="text-[#00796b] text-[10px] font-bold hover:underline"
                              >
                                Reply
                              </button>
                            )}
                            <button 
                              onClick={() => handleDeleteMessage(msg.id)}
                              className="text-red-500 hover:text-red-700 transition-colors"
                              title="Delete Message"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <p className="text-gray-700 text-sm whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div id="message-form" className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h6 className="font-extrabold text-gray-900 mb-4 flex items-center gap-2">
                  <Send size={18} className="text-[#00796b]" /> {messageForm.recipient_id ? `Reply to ${clinics.find(c => String(c.id || "") === messageForm.recipient_id)?.name || 'User'}` : 'Send Message'}
                </h6>
                <div className="space-y-4">
                  <select 
                    value={messageForm.recipient_id}
                    onChange={(e) => setMessageForm({ ...messageForm, recipient_id: e.target.value })}
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-bold outline-hidden"
                  >
                    <option value="" disabled>Select Recipient</option>
                    <option value="admin">Carebridge+ Admin</option>
                    <optgroup label="Clinics">
                      {clinics.map((c, index) => (
                        <option key={`${c.id}-${index}`} value={c.id}>{c.name}</option>
                      ))}
                    </optgroup>
                  </select>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={messageForm.content}
                      onChange={(e) => setMessageForm({ ...messageForm, content: e.target.value })}
                      placeholder="Type your message..." 
                      className="flex-1 bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-medium outline-hidden" 
                    />
                    <button 
                      onClick={handleMessageSubmit}
                      className="bg-[#00796b] text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-[#00796b]/20"
                    >
                      <ArrowRight size={20} />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "profile" && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
            >
              {/* Sticky Header Actions */}
              <div className="sticky top-0 z-30 flex items-center justify-between mb-8 bg-[#F8FAFC]/80 backdrop-blur-md py-4 border-b border-gray-200/50">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">Hospital Profile</h1>
                  <p className="text-sm text-gray-500">Manage your hospital's public information and services</p>
                </div>
                <div className="flex items-center gap-3">
                  {!isEditingProfile ? (
                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition-all shadow-sm"
                    >
                      <PenBox size={18} />
                      Edit Profile
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => setIsEditingProfile(false)}
                        className="px-6 py-2.5 bg-white border border-gray-200 text-gray-600 rounded-xl font-semibold hover:bg-gray-50 transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleProfileSave}
                        className="flex items-center gap-2 px-8 py-2.5 bg-[#1E88E5] text-white rounded-xl font-semibold hover:bg-[#1976D2] transition-all shadow-lg shadow-blue-200"
                      >
                        <SaveIcon size={18} />
                        Save Changes
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column - Main Content */}
                <div className="lg:col-span-2 space-y-8">
                  
                  {/* Profile Header Card */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 overflow-hidden">
                    <div className="h-48 bg-gradient-to-r from-[#1E88E5] to-[#42A5F5] relative">
                      {isEditingProfile && (
                        <button className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-all">
                          <Camera size={20} />
                        </button>
                      )}
                    </div>
                    <div className="px-8 pb-8">
                      <div className="relative -mt-16 mb-6 flex items-end justify-between">
                        <div className="relative">
                          <div className="w-32 h-32 rounded-3xl bg-white p-1 shadow-xl border border-gray-100 overflow-hidden">
                            <div className="w-full h-full rounded-2xl bg-gray-50 flex items-center justify-center text-[#1E88E5]">
                              <HospitalIcon size={48} />
                            </div>
                          </div>
                          {isEditingProfile && (
                            <button className="absolute -bottom-2 -right-2 p-2 bg-[#1E88E5] text-white rounded-xl shadow-lg border-2 border-white">
                              <Camera size={16} />
                            </button>
                          )}
                        </div>
                        <div className="flex gap-2 mb-2">
                          <span className="px-4 py-1.5 bg-green-50 text-green-600 rounded-full text-xs font-bold flex items-center gap-1.5 border border-green-100">
                            <ShieldCheck size={14} />
                            Verified Hospital
                          </span>
                        </div>
                      </div>
                      
                      <div className="space-y-1">
                        <h2 className="text-3xl font-bold text-gray-900">{profileForm.name || "Hospital Name"}</h2>
                        <div className="flex items-center gap-4 text-gray-500">
                          <div className="flex items-center gap-1.5">
                            <MapPin size={16} className="text-[#1E88E5]" />
                            <span className="text-sm font-medium">{profileForm.city || "City, State"}</span>
                          </div>
                          <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                          <div className="flex items-center gap-1.5">
                            <Award size={16} className="text-orange-400" />
                            <span className="text-sm font-medium">{profileForm.category}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bed Availability Card */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-red-50 text-red-600 rounded-2xl">
                          <Activity size={24} />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">Bed Availability</h3>
                          <p className="text-sm text-gray-500">Real-time bed status for referrals</p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <div className="p-6 bg-red-50/50 rounded-3xl border border-red-100">
                        <label className="text-xs font-bold text-red-600 uppercase tracking-wider mb-2 block">ICU Beds</label>
                        <div className="flex items-center justify-between">
                          <span className="text-3xl font-bold text-gray-900">{profileForm.bedsICU}</span>
                          {isEditingProfile && (
                            <input 
                              type="number"
                              value={profileForm.bedsICU}
                              onChange={(e) => setProfileForm({ ...profileForm, bedsICU: parseInt(e.target.value) || 0 })}
                              className="w-20 bg-white border border-red-200 rounded-xl px-3 py-2 text-center font-bold outline-hidden focus:ring-2 focus:ring-red-500"
                            />
                          )}
                        </div>
                      </div>
                      <div className="p-6 bg-blue-50/50 rounded-3xl border border-blue-100">
                        <label className="text-xs font-bold text-blue-600 uppercase tracking-wider mb-2 block">General Beds</label>
                        <div className="flex items-center justify-between">
                          <span className="text-3xl font-bold text-gray-900">{profileForm.bedsGeneral}</span>
                          {isEditingProfile && (
                            <input 
                              type="number"
                              value={profileForm.bedsGeneral}
                              onChange={(e) => setProfileForm({ ...profileForm, bedsGeneral: parseInt(e.target.value) || 0 })}
                              className="w-20 bg-white border border-blue-200 rounded-xl px-3 py-2 text-center font-bold outline-hidden focus:ring-2 focus:ring-blue-500"
                            />
                          )}
                        </div>
                      </div>
                      <div className="p-6 bg-green-50/50 rounded-3xl border border-green-100">
                        <label className="text-xs font-bold text-green-600 uppercase tracking-wider mb-2 block">Ventilators</label>
                        <div className="flex items-center justify-between">
                          <span className="text-3xl font-bold text-gray-900">{profileForm.bedsVentilator}</span>
                          {isEditingProfile && (
                            <input 
                              type="number"
                              value={profileForm.bedsVentilator}
                              onChange={(e) => setProfileForm({ ...profileForm, bedsVentilator: parseInt(e.target.value) || 0 })}
                              className="w-20 bg-white border border-green-200 rounded-xl px-3 py-2 text-center font-bold outline-hidden focus:ring-2 focus:ring-green-500"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Hospital Details Form */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="p-3 bg-blue-50 text-[#1E88E5] rounded-2xl">
                        <Building size={24} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Hospital Information</h3>
                        <p className="text-sm text-gray-500">General details and contact information</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 ml-1">Hospital Name</label>
                        <div className="relative group">
                          <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            type="text"
                            disabled={!isEditingProfile}
                            value={profileForm.name}
                            onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-transparent rounded-2xl font-medium text-gray-900 outline-hidden focus:bg-white focus:border-[#1E88E5]/20 focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="Enter hospital name"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 ml-1">Category</label>
                        <div className="relative group">
                          <Award className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            type="text"
                            disabled={!isEditingProfile}
                            value={profileForm.category}
                            onChange={(e) => setProfileForm({ ...profileForm, category: e.target.value })}
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-transparent rounded-2xl font-medium text-gray-900 outline-hidden focus:bg-white focus:border-[#1E88E5]/20 focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="e.g. Multi-Specialty"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 ml-1">Helpline Number</label>
                        <div className="relative group">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            type="text"
                            disabled={!isEditingProfile}
                            value={profileForm.helpline}
                            onChange={(e) => setProfileForm({ ...profileForm, helpline: e.target.value })}
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-transparent rounded-2xl font-medium text-gray-900 outline-hidden focus:bg-white focus:border-[#1E88E5]/20 focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="Emergency helpline"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 ml-1">Contact Number</label>
                        <div className="relative group">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            type="text"
                            disabled={!isEditingProfile}
                            value={profileForm.contact_no}
                            onChange={(e) => setProfileForm({ ...profileForm, contact_no: e.target.value })}
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-transparent rounded-2xl font-medium text-gray-900 outline-hidden focus:bg-white focus:border-[#1E88E5]/20 focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="General contact"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 ml-1">Email Address</label>
                        <div className="relative group">
                          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            type="email"
                            disabled={!isEditingProfile}
                            value={profileForm.email}
                            onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-transparent rounded-2xl font-medium text-gray-900 outline-hidden focus:bg-white focus:border-[#1E88E5]/20 focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="hospital@example.com"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-semibold text-gray-700 ml-1">Website</label>
                        <div className="relative group">
                          <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            type="text"
                            disabled={!isEditingProfile}
                            value={profileForm.website}
                            onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                            className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-2 border-transparent rounded-2xl font-medium text-gray-900 outline-hidden focus:bg-white focus:border-[#1E88E5]/20 focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="www.hospital.com"
                          />
                        </div>
                      </div>

                      <div className="md:col-span-2 space-y-2">
                        <label className="text-sm font-semibold text-gray-700 ml-1">Full Address</label>
                        <div className="relative group">
                          <MapPin className="absolute left-4 top-6 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <textarea 
                            disabled={!isEditingProfile}
                            value={profileForm.address}
                            onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                            className="w-full pl-12 pr-4 py-4 bg-gray-50 border-2 border-transparent rounded-2xl font-medium text-gray-900 outline-hidden focus:bg-white focus:border-[#1E88E5]/20 focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70 min-h-[100px]"
                            placeholder="Enter full hospital address"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Hospital Hours Card */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl">
                        <Clock size={24} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-gray-900">Hospital Hours</h3>
                        <p className="text-sm text-gray-500">Set your hospital's operational hours</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {Object.entries(profileForm.hours).map(([day, config]) => (
                        <div key={day} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 gap-4">
                          <div className="flex items-center gap-3 min-w-[120px]">
                            <div className={`w-2 h-2 rounded-full ${config.closed ? 'bg-red-400' : 'bg-green-400'}`} />
                            <span className="font-bold text-gray-700">{day}</span>
                          </div>
                          
                          <div className="flex items-center gap-4 flex-1 justify-end">
                            {config.closed ? (
                              <span className="text-sm font-bold text-red-500 px-4 py-1 bg-red-50 rounded-lg">Closed</span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <input 
                                  type="time"
                                  disabled={!isEditingProfile}
                                  value={config.open}
                                  onChange={(e) => {
                                    const newHours = { ...profileForm.hours };
                                    newHours[day as keyof typeof profileForm.hours].open = e.target.value;
                                    setProfileForm({ ...profileForm, hours: newHours });
                                  }}
                                  className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-sm font-medium outline-hidden focus:ring-2 focus:ring-purple-500 disabled:bg-transparent disabled:border-transparent"
                                />
                                <span className="text-gray-400">to</span>
                                <input 
                                  type="time"
                                  disabled={!isEditingProfile}
                                  value={config.close}
                                  onChange={(e) => {
                                    const newHours = { ...profileForm.hours };
                                    newHours[day as keyof typeof profileForm.hours].close = e.target.value;
                                    setProfileForm({ ...profileForm, hours: newHours });
                                  }}
                                  className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-sm font-medium outline-hidden focus:ring-2 focus:ring-purple-500 disabled:bg-transparent disabled:border-transparent"
                                />
                              </div>
                            )}
                            
                            {isEditingProfile && (
                              <button 
                                onClick={() => {
                                  const newHours = { ...profileForm.hours };
                                  newHours[day as keyof typeof profileForm.hours].closed = !config.closed;
                                  setProfileForm({ ...profileForm, hours: newHours });
                                }}
                                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                                  config.closed 
                                    ? 'bg-green-100 text-green-600 hover:bg-green-200' 
                                    : 'bg-red-100 text-red-600 hover:bg-red-200'
                                }`}
                              >
                                {config.closed ? 'Open' : 'Mark Closed'}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Running Schemes Card */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-orange-50 text-orange-600 rounded-2xl">
                          <FileContract size={24} />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">Running Schemes</h3>
                          <p className="text-sm text-gray-500">Government and private health schemes accepted</p>
                        </div>
                      </div>
                      {isEditingProfile && (
                        <div className="flex items-center gap-2">
                          <input 
                            type="text"
                            value={newScheme}
                            onChange={(e) => setNewScheme(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && (setProfileForm({ ...profileForm, schemes: [...profileForm.schemes, newScheme] }), setNewScheme(""))}
                            placeholder="Add new scheme..."
                            className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-hidden focus:ring-2 focus:ring-orange-500"
                          />
                          <button 
                            onClick={() => {
                              if (newScheme) {
                                setProfileForm({ ...profileForm, schemes: [...profileForm.schemes, newScheme] });
                                setNewScheme("");
                              }
                            }}
                            className="p-2 bg-orange-500 text-white rounded-xl hover:bg-orange-600 transition-colors"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {profileForm.schemes.map((scheme, idx) => (
                        <div key={idx} className="flex items-center gap-2 px-4 py-2 bg-orange-50 text-orange-700 rounded-2xl border border-orange-100 font-semibold text-sm">
                          {scheme}
                          {isEditingProfile && (
                            <button 
                              onClick={() => setProfileForm({ ...profileForm, schemes: profileForm.schemes.filter((_, i) => i !== idx) })}
                              className="p-1 hover:bg-orange-200 rounded-full transition-colors"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                      {profileForm.schemes.length === 0 && (
                        <p className="text-sm text-gray-400 italic">No schemes added yet</p>
                      )}
                    </div>
                  </div>

                  {/* Specialists / Doctors Card */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-green-50 text-green-600 rounded-2xl">
                          <UserMd size={24} />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">Specialists & Doctors</h3>
                          <p className="text-sm text-gray-500">Manage your hospital's medical team</p>
                        </div>
                      </div>
                      {isEditingProfile && (
                        <button 
                          onClick={() => setProfileForm({ ...profileForm, specialists: [...profileForm.specialists, { name: "", qualification: "", department: "", timing: "", contact: "" }] })}
                          className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all shadow-lg shadow-green-200"
                        >
                          <Plus size={18} />
                          Add Specialist
                        </button>
                      )}
                    </div>

                    <div className="space-y-4">
                      {profileForm.specialists.map((doc, idx) => (
                        <div key={idx} className="p-6 bg-gray-50 rounded-3xl border border-gray-100 relative group">
                          {isEditingProfile && (
                            <button 
                              onClick={() => setProfileForm({ ...profileForm, specialists: profileForm.specialists.filter((_, i) => i !== idx) })}
                              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-500 transition-colors"
                            >
                              <TrashIcon size={18} />
                            </button>
                          )}
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Doctor Name</label>
                              <input 
                                type="text"
                                disabled={!isEditingProfile}
                                value={doc.name}
                                onChange={(e) => {
                                  const newDocs = [...profileForm.specialists];
                                  newDocs[idx].name = e.target.value;
                                  setProfileForm({ ...profileForm, specialists: newDocs });
                                }}
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold outline-hidden focus:ring-2 focus:ring-green-500 disabled:bg-transparent disabled:border-transparent"
                                placeholder="Dr. Name"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Qualification</label>
                              <input 
                                type="text"
                                disabled={!isEditingProfile}
                                value={doc.qualification}
                                onChange={(e) => {
                                  const newDocs = [...profileForm.specialists];
                                  newDocs[idx].qualification = e.target.value;
                                  setProfileForm({ ...profileForm, specialists: newDocs });
                                }}
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold outline-hidden focus:ring-2 focus:ring-green-500 disabled:bg-transparent disabled:border-transparent"
                                placeholder="MBBS, MD"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Department</label>
                              <input 
                                type="text"
                                disabled={!isEditingProfile}
                                value={doc.department}
                                onChange={(e) => {
                                  const newDocs = [...profileForm.specialists];
                                  newDocs[idx].department = e.target.value;
                                  setProfileForm({ ...profileForm, specialists: newDocs });
                                }}
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold outline-hidden focus:ring-2 focus:ring-green-500 disabled:bg-transparent disabled:border-transparent"
                                placeholder="Cardiology"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Timing</label>
                              <input 
                                type="text"
                                disabled={!isEditingProfile}
                                value={doc.timing}
                                onChange={(e) => {
                                  const newDocs = [...profileForm.specialists];
                                  newDocs[idx].timing = e.target.value;
                                  setProfileForm({ ...profileForm, specialists: newDocs });
                                }}
                                className="w-full bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm font-bold outline-hidden focus:ring-2 focus:ring-green-500 disabled:bg-transparent disabled:border-transparent"
                                placeholder="10 AM - 2 PM"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                      {profileForm.specialists.length === 0 && (
                        <div className="text-center py-12 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                          <UserMd size={48} className="mx-auto text-gray-300 mb-4" />
                          <p className="text-gray-500 font-medium">No specialists added yet</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Gallery Section */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-purple-50 text-purple-600 rounded-2xl">
                          <ImageIcon size={24} />
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-gray-900">Hospital Gallery</h3>
                          <p className="text-sm text-gray-500">Showcase your hospital's infrastructure</p>
                        </div>
                      </div>
                      {isEditingProfile && (
                        <button className="flex items-center gap-2 px-4 py-2 bg-purple-50 text-purple-600 rounded-xl font-semibold hover:bg-purple-100 transition-all">
                          <Upload size={18} />
                          Upload Photos
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {profileForm.gallery.map((img, idx) => (
                        <div key={idx} className="aspect-square rounded-2xl bg-gray-100 relative group overflow-hidden">
                          <img src={img} alt={`Gallery ${idx}`} className="w-full h-full object-cover" />
                          {isEditingProfile && (
                            <button 
                              onClick={() => setProfileForm({ ...profileForm, gallery: profileForm.gallery.filter((_, i) => i !== idx) })}
                              className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <X size={14} />
                            </button>
                          )}
                        </div>
                      ))}
                      {isEditingProfile && (
                        <button className="aspect-square rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 text-gray-400 hover:text-purple-500 hover:border-purple-200 hover:bg-purple-50 transition-all">
                          <Plus size={24} />
                          <span className="text-xs font-bold">Add Photo</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column - Sidebar Panels */}
                <div className="space-y-8">
                  {/* Profile Completion Card */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <h4 className="text-lg font-bold text-gray-900 mb-6">Profile Completion</h4>
                    <div className="space-y-6">
                      <div className="relative h-4 bg-gray-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: "85%" }}
                          className="absolute h-full bg-gradient-to-r from-[#1E88E5] to-[#42A5F5] rounded-full"
                        />
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-bold text-gray-500">85% Complete</span>
                        <span className="text-xs font-bold text-[#1E88E5] bg-blue-50 px-2 py-1 rounded-lg">Excellent</span>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-2xl">
                          <div className="p-1.5 bg-green-100 text-green-600 rounded-lg mt-0.5">
                            <CheckSquare size={14} />
                          </div>
                          <p className="text-xs text-gray-600 leading-relaxed font-medium">Basic info completed</p>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-blue-50/50 rounded-2xl border border-blue-100/50">
                          <div className="p-1.5 bg-blue-100 text-[#1E88E5] rounded-lg mt-0.5">
                            <Plus size={14} />
                          </div>
                          <p className="text-xs text-blue-700 leading-relaxed font-bold">Add more gallery photos to reach 100%</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Patient View Preview */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="text-lg font-bold text-gray-900">Patient View</h4>
                      <span className="px-2 py-1 bg-gray-100 text-gray-500 rounded-lg text-[10px] font-bold uppercase tracking-wider">Preview</span>
                    </div>
                    <div className="rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
                      <div className="h-24 bg-gray-100 relative">
                        <div className="absolute -bottom-6 left-4 w-12 h-12 rounded-xl bg-white p-0.5 shadow-md">
                          <div className="w-full h-full rounded-lg bg-blue-50 flex items-center justify-center text-[#1E88E5]">
                            <HospitalIcon size={20} />
                          </div>
                        </div>
                      </div>
                      <div className="p-4 pt-8 space-y-3">
                        <div>
                          <h5 className="font-bold text-gray-900 text-sm truncate">{profileForm.name || "Hospital Name"}</h5>
                          <p className="text-[10px] text-gray-500 font-medium">{profileForm.city || "City, State"}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          {[1,2,3,4,5].map(s => <Star key={s} size={10} className="fill-orange-400 text-orange-400" />)}
                          <span className="text-[10px] font-bold text-gray-400 ml-1">(4.8)</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {profileForm.departments.slice(0, 2).map((d, i) => (
                            <span key={i} className="px-2 py-0.5 bg-blue-50 text-[#1E88E5] rounded-md text-[8px] font-bold">{d}</span>
                          ))}
                        </div>
                        <button className="w-full py-2 bg-[#1E88E5] text-white rounded-xl text-[10px] font-bold hover:bg-[#1976D2] transition-colors">
                          Book Appointment
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Location Card */}
                  <div className="bg-white rounded-[32px] shadow-xl shadow-gray-200/50 border border-gray-100 p-8">
                    <h4 className="text-lg font-bold text-gray-900 mb-6">Location</h4>
                    <div className="rounded-3xl overflow-hidden h-48 bg-gray-100 relative group">
                      <img 
                        src="https://picsum.photos/seed/map/400/300" 
                        alt="Map" 
                        className="w-full h-full object-cover opacity-80 group-hover:scale-110 transition-transform duration-700"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-xl border-2 border-[#1E88E5] text-[#1E88E5] animate-bounce">
                          <MapPin size={20} />
                        </div>
                      </div>
                      <div className="absolute bottom-3 right-3">
                        <button className="p-2 bg-white rounded-xl shadow-lg text-[#1E88E5] hover:bg-[#1E88E5] hover:text-white transition-all">
                          <ExternalLink size={16} />
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 flex items-start gap-3">
                      <div className="p-2 bg-blue-50 text-[#1E88E5] rounded-lg">
                        <MapPin size={16} />
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed font-medium">
                        {profileForm.address || "No address provided yet"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "history" && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="flex gap-2 mb-2">
                <button 
                  onClick={() => setReferralView("history")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    referralView === "history" 
                      ? "bg-[#00796b] text-white shadow-md" 
                      : `${darkMode ? 'bg-white/5 text-gray-400 border-white/10' : 'bg-white text-gray-500 border-gray-100'} border`
                  }`}
                >
                  All History
                </button>
                <button 
                  onClick={() => setReferralView("discharged")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    referralView === "discharged" 
                      ? "bg-[#0a9396] text-white shadow-md" 
                      : `${darkMode ? 'bg-white/5 text-gray-400 border-white/10' : 'bg-white text-gray-500 border-gray-100'} border`
                  }`}
                >
                  Discharged
                </button>
              </div>

              <div className={`${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'} p-6 rounded-3xl shadow-sm border space-y-4`}>
                <div className="flex flex-wrap gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2 block">Search Patient / Clinic / Status</label>
                    <input 
                      type="text" 
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      placeholder="Search by name, clinic or status..." 
                      className={`w-full ${darkMode ? 'bg-white/5 text-white placeholder-white/20' : 'bg-gray-50 text-gray-900'} border-none rounded-xl px-4 py-3 text-sm font-bold outline-hidden`} 
                    />
                  </div>
                  <div className="flex-1 min-w-[150px]">
                    <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2 block">From Date</label>
                    <input 
                      type="date" 
                      value={historyDateFrom}
                      onChange={(e) => setHistoryDateFrom(e.target.value)}
                      className={`w-full ${darkMode ? 'bg-white/5 text-white color-scheme-dark' : 'bg-gray-50 text-gray-900'} border-none rounded-xl px-4 py-3 text-sm font-bold outline-hidden`} 
                    />
                  </div>
                  <div className="flex-1 min-w-[150px]">
                    <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2 block">To Date</label>
                    <input 
                      type="date" 
                      value={historyDateTo}
                      onChange={(e) => setHistoryDateTo(e.target.value)}
                      className={`w-full ${darkMode ? 'bg-white/5 text-white color-scheme-dark' : 'bg-gray-50 text-gray-900'} border-none rounded-xl px-4 py-3 text-sm font-bold outline-hidden`} 
                    />
                  </div>
                </div>
              </div>

              <div className={`${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'} rounded-3xl shadow-sm border overflow-hidden`}>
                <div className={`p-4 border-b ${darkMode ? 'border-white/5 text-emerald-400' : 'border-gray-50 text-[#00796b]'} flex items-center gap-2 font-extrabold text-sm`}>
                  <Clock size={18} /> Past Referrals
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className={`${darkMode ? 'bg-white/5' : 'bg-gray-50'}`}>
                      <tr>
                        <th className="px-6 py-4 text-[10px] font-extrabold text-gray-400 uppercase">Referral Date</th>
                        <th className="px-6 py-4 text-[10px] font-extrabold text-gray-400 uppercase">Patient</th>
                        <th className="px-6 py-4 text-[10px] font-extrabold text-gray-400 uppercase">Consultant Doctor</th>
                        <th className="px-6 py-4 text-[10px] font-extrabold text-gray-400 uppercase">Referred By</th>
                        <th className="px-6 py-4 text-[10px] font-extrabold text-gray-400 uppercase">Status</th>
                        <th className="px-6 py-4 text-[10px] font-extrabold text-gray-400 uppercase text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${darkMode ? 'divide-white/5' : 'divide-gray-50'}`}>
                      {(filteredReferrals || [])
                        .filter(r => {
                          if (referralView === "discharged") return r.status === 'discharged';
                          if (referralView === "history") return r.status === 'admitted';
                          return r.status !== 'pending';
                        })
                        .map((ref, index) => (
                          <tr key={`${ref.id}-${index}`} className={`hover:${darkMode ? 'bg-white/5' : 'bg-gray-50'} transition-colors`}>
                            <td className="px-6 py-4">
                              <div className="text-red-500 text-xs font-bold">{formatISTDate(ref.createdAt || ref.created_at)}</div>
                              <div className="text-gray-400 text-[10px] font-bold">{formatISTTime(ref.createdAt || ref.created_at)}</div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="relative">
                                  <img 
                                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${ref.patientName}&backgroundColor=${ref.patientGender === 'F' ? 'ffc0cb' : 'b6e3f4'}`} 
                                    alt="Patient" 
                                    className="w-8 h-8 rounded-full border border-gray-200 dark:border-white/10 bg-white holographic-avatar"
                                    referrerPolicy="no-referrer"
                                  />
                                  <div className="absolute -bottom-1 -right-1 bg-white dark:bg-gray-800 rounded-full p-0.5 shadow-xs border border-gray-100 dark:border-white/10 text-[8px]">
                                    {ref.patientGender === 'F' ? "♀️" : "♂️"}
                                  </div>
                                </div>
                                <div className="flex-1">
                                  <div className={`font-bold ${darkMode ? 'text-white' : 'text-gray-900'}`}>{ref.patientName} ({ref.patientAge}Y)</div>
                                  <div className="flex flex-wrap items-center gap-2 mt-1">
                                    <div className="text-gray-400 text-[10px] font-bold uppercase">{ref.department}</div>
                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                      ref.patientCondition === 'Emergency' ? 'text-red-600 bg-red-50' : 'text-green-600 bg-green-50'
                                    }`}>
                                      {ref.patientCondition || 'Stable'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className={`${darkMode ? 'text-emerald-400' : 'text-[#00796b]'} font-bold text-sm`}>
                                {ref.doctorName && ref.doctorName !== "any" ? `Dr. ${ref.doctorName}` : "Any Available"}
                              </div>
                              <div className="text-gray-400 text-[10px] font-bold uppercase tracking-wider">{ref.department}</div>
                            </td>
                            <td className="px-6 py-4">
                              <div className={`${darkMode ? 'text-emerald-400' : 'text-[#00796b]'} font-bold text-sm`}>{ref.clinicName || 'Clinic Partner'}</div>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase ${
                                ref.status === 'admitted' ? "bg-green-100 text-green-600" :
                                ref.status === 'discharged' ? "bg-blue-100 text-blue-600" :
                                ref.status === 'not_willing' ? "bg-orange-100 text-orange-600" :
                                ref.status === 'not_reachable' ? "bg-gray-100 text-gray-600" :
                                "bg-blue-100 text-blue-600"
                              }`}>
                                {ref.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {ref.status === 'admitted' && (
                                  <button 
                                    onClick={() => handleDischarge(ref)}
                                    className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold shadow-sm flex items-center gap-1 active:scale-95"
                                  >
                                    <LogOut size={12} /> Discharge
                                  </button>
                                )}
                                <button 
                                  onClick={() => { setSelectedReferral(ref); setShowDetailModal(true); }}
                                  className={`${darkMode ? 'bg-white/5 text-emerald-400 hover:bg-white/10' : 'bg-emerald-50 text-[#00796b] hover:bg-emerald-100'} font-bold text-xs px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1`}
                                >
                                  <FileContract size={14} /> View
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ConfirmationModal
          isOpen={confirmModal.isOpen}
          onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
          onConfirm={confirmModal.onConfirm}
          title={confirmModal.title}
          message={confirmModal.message}
          type={confirmModal.type}
          confirmText="Yes, Update"
        />

        {/* Referral Detail Modal */}
        <AnimatePresence>
          {showDetailModal && selectedReferral && (
            <motion.div 
              key="referral-detail-modal-wrapper"
              className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4"
            >
              <motion.div 
                key="referral-detail-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowDetailModal(false)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              />
              <motion.div
                key="referral-detail-modal-content"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className="bg-white dark:bg-gray-800 w-full max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="bg-[#00796b] p-6 text-white shrink-0">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4">
                      <img 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${selectedReferral.patientName}&backgroundColor=${selectedReferral.patientGender === 'F' ? 'ffc0cb' : 'b6e3f4'}`} 
                        alt="Patient" 
                        className="w-16 h-16 rounded-full border-2 border-white/30 bg-white"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h3 className="text-xl font-extrabold">{selectedReferral.patientName}</h3>
                        <p className="text-white/70 text-xs font-bold mt-1">
                          {selectedReferral.patientAge}Y, {selectedReferral.patientGender === 'F' ? 'Female' : 'Male'} • {selectedReferral.patientPhone}
                        </p>
                      </div>
                    </div>
                    <button onClick={() => setShowDetailModal(false)} className="text-white/50 hover:text-white">
                      <X size={24} />
                    </button>
                  </div>
                </div>

                <div className="p-6 overflow-y-auto bg-gray-50 dark:bg-white/5 flex-grow space-y-6 no-scrollbar">
                  {/* Section: Clinical Details */}
                  <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm space-y-4 border border-gray-100 dark:border-white/10">
                    <h4 className="text-[#00796b] font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-2 border-b border-gray-50 dark:border-white/5 pb-2">
                      <Stethoscope size={14} /> Clinical Information
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-extrabold text-gray-400 uppercase block mb-1">Department</label>
                        <p className="font-bold text-gray-900 dark:text-gray-100">{selectedReferral.department}</p>
                      </div>
                      <div>
                        <label className="text-[10px] font-extrabold text-gray-400 uppercase block mb-1">Condition</label>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase ${
                          selectedReferral.patientCondition === 'Emergency' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600 font-bold'
                        }`}>
                          {selectedReferral.patientCondition}
                        </span>
                      </div>
                      <div className="col-span-1 sm:col-span-2">
                        <label className="text-[10px] font-extrabold text-gray-400 uppercase block mb-1">Diagnosis</label>
                        <p className="font-bold text-gray-900 dark:text-gray-200 bg-gray-50 dark:bg-white/5 p-3 rounded-xl border border-gray-100 dark:border-white/10">{selectedReferral.diagnosis}</p>
                      </div>
                      {selectedReferral.doctorName && selectedReferral.doctorName !== 'any' && (
                        <div className="col-span-1 sm:col-span-2">
                          <label className="text-[10px] font-extrabold text-gray-400 uppercase block mb-1">Requested Consultant</label>
                          <p className="font-black text-[#00796b] dark:text-[#0a9396] flex items-center gap-2">
                            <UserMd size={16} /> Dr. {selectedReferral.doctorName}
                          </p>
                        </div>
                      )}
                      {selectedReferral.note && (
                        <div className="col-span-1 sm:col-span-2">
                          <label className="text-[10px] font-extrabold text-gray-400 uppercase block mb-1">Clinical Note</label>
                          <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed italic">"{selectedReferral.note}"</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Section: Referral Source */}
                  <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm space-y-4 border border-gray-100 dark:border-white/10">
                    <h4 className="text-[#00796b] font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-2 border-b border-gray-50 dark:border-white/5 pb-2">
                      <HospitalIcon size={14} /> Referral Source
                    </h4>
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-extrabold text-gray-900 dark:text-gray-100">{selectedReferral.clinicName}</p>
                        <p className="text-gray-500 dark:text-gray-400 text-xs font-bold mt-0.5">Clinic Partner</p>
                      </div>
                      <a href={`tel:${selectedReferral.clinicContact}`} className="bg-green-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md flex items-center gap-2">
                        <Phone size={14} /> Call Clinic
                      </a>
                    </div>
                  </div>

                  {/* Section: Financial Status */}
                  <div className="bg-white dark:bg-gray-800 p-5 rounded-2xl shadow-sm space-y-4 border border-gray-100 dark:border-white/10">
                    <h4 className="text-[#00796b] font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-2 border-b border-gray-50 dark:border-white/5 pb-2">
                      <IndianRupee size={14} /> Financial & Scheme Details
                    </h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-extrabold text-gray-400 uppercase block mb-1">Economic Condition</label>
                        <p className="font-bold text-gray-900 dark:text-gray-100">{selectedReferral.economicalCondition || 'General'}</p>
                      </div>
                      <div>
                        <label className="text-[10px] font-extrabold text-gray-400 uppercase block mb-1">Applicable Scheme</label>
                        <p className="font-bold text-emerald-600 dark:text-emerald-400">{selectedReferral.applicableScheme || 'Private / Cashless'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-gray-50 dark:bg-gray-900/50 border-t border-gray-100 dark:border-white/10 flex gap-3 shrink-0">
                  <button 
                    onClick={() => setShowDetailModal(false)}
                    className="flex-1 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 font-bold py-3 rounded-xl"
                  >
                    Close
                  </button>
                  {selectedReferral.status === 'pending' && (
                    <button 
                      onClick={() => {
                        setShowDetailModal(false);
                        handleStatusUpdate(selectedReferral.id, 'admitted');
                      }}
                      className="flex-1 bg-[#00796b] text-white font-bold py-3 rounded-xl shadow-lg shadow-[#00796b]/20"
                    >
                      Admit Patient
                    </button>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Bar Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-white/10 px-6 py-3 flex items-center justify-between z-40 lg:hidden shadow-[0_-4px_10px_rgba(0,0,0,0.03)]">
          {[
            { id: "dashboard", icon: Home, label: "Home" },
            { id: "menu", icon: Menu, label: "Menu" },
            { id: "referrals", icon: Bell, label: "Referral" },
            { id: "inbox", icon: Mail, label: "Inbox" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === 'menu') {
                  setIsSidebarOpen(true);
                } else {
                  setActiveTab(item.id);
                  setIsSidebarOpen(false);
                }
              }}
              className={`flex flex-col items-center gap-1 transition-all ${
                (activeTab === item.id || (item.id === 'menu' && isSidebarOpen))
                  ? "text-[#005f73] dark:text-[#0a9396]" 
                  : "text-gray-400 dark:text-gray-500"
              }`}
            >
              <item.icon size={20} className={activeTab === item.id ? "scale-110" : ""} />
              <span className="text-[10px] font-black uppercase tracking-tighter">{item.label}</span>
            </button>
          ))}
        </nav>
      </main>
    </div>
    </div>
  );
}
