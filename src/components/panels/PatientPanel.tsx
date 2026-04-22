import React, { useState, useEffect, useMemo } from "react";
import { 
  Search, 
  Mic,
  Bell, 
  Clock, 
  Activity, 
  Calendar, 
  MapPin, 
  Phone, 
  User as UserIcon, 
  Pill, 
  Plus, 
  Trash2, 
  Edit2, 
  Check, 
  X, 
  ChevronRight, 
  Heart, 
  Droplets, 
  Dumbbell, 
  Utensils, 
  LogOut,
  Star,
  Zap,
  Crown,
  Info,
  ChevronDown,
  ChevronUp,
  Shield,
  Hospital,
  Stethoscope,
  Users,
  FileText,
  AlertCircle,
  Leaf,
  History as HistoryIcon,
  ArrowLeft,
  Flame,
  Trophy,
  Wind,
  Map,
  PhoneCall,
  UserCheck,
  FileSearch,
  LayoutDashboard,
  Settings,
  MessageSquare,
  Share2,
  Hash,
  Smartphone,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  Syringe,
  Droplet,
  GlassWater,
  FlaskConical,
  Boxes,
  Monitor,
  Timer,
  CalendarDays,
  Menu,
  Sun,
  Moon,
  Edit3,
  Footprints,
  Eye,
  Brain,
  ListTodo,
  Smile,
  Zap as HighEnergyIcon,
  Wind as LowEnergyIcon,
  Timer as WeightIcon,
  ClipboardList,
  BriefcaseMedical,
  HeartHandshake,
  Camera,
  Upload,
  Volume2,
  Vibrate,
  CircleDot,
  Waves,
  ArrowDownCircle,
  HandHeart,
  Box,
  Square,
  Circle,
  RefreshCw,
  MoreVertical,
  Smartphone as SmartphoneIcon,
  Plus as PlusIcon,
  X as XIcon,
} from "lucide-react";
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Legend
} from 'recharts';
import { motion, AnimatePresence } from "framer-motion";
import ConfirmationModal from "../../components/ui/ConfirmationModal";
import { formatISTDate, formatISTTime, useLiveClock, getISTDateString } from "../../utils/dateUtils";
import { firebaseService } from "../../services/apiService";
import { db, auth } from "../../firebase";
import { handleFirestoreError, OperationType } from "../../utils/firestoreErrorHandler";
import { collection, query, where, onSnapshot, serverTimestamp, addDoc, doc, getDoc, setDoc } from "firebase/firestore";
import { MedicineForm } from "../../types";

const MEDICINE_FORMS = [
  { id: 'round_tablet', label: 'Round Tablet', icon: Pill },
  { id: 'oval_tablet', label: 'Oval Tablet', icon: Pill },
  { id: 'hard_capsule', label: 'Hard Capsule', icon: Pill },
  { id: 'soft_capsule', label: 'Soft Gel Capsule', icon: Pill },
  { id: 'solution', label: 'Solution/Suspension', icon: GlassWater },
  { id: 'drop', label: 'Drop', icon: Droplet },
  { id: 'tube', label: 'Tube', icon: Zap },
  { id: 'inhaler', label: 'L-Shaped Inhaler', icon: Wind },
  { id: 'nasal_spray', label: 'Nasal Spray', icon: Droplets },
  { id: 'prefilled_pen', label: 'Prefilled Pen', icon: Syringe },
  { id: 'gummy', label: 'Gummy', icon: Circle },
  { id: 'powder', label: 'Powder', icon: FlaskConical },
  { id: 'patch', label: 'Patch', icon: Square },
  { id: 'lozenges', label: 'Lozenges', icon: CircleDot },
  { id: 'effervescent', label: 'Effervescent', icon: Waves },
  { id: 'suppository', label: 'Suppository', icon: ArrowDownCircle },
  { id: 'pump_dispenser', label: 'Pump Dispenser', icon: HandHeart },
];

const MEDICINE_COLORS = [
  { id: 'red', value: '#EF4444' },
  { id: 'blue', value: '#1E88E5' },
  { id: 'white', value: '#FFFFFF' },
  { id: 'orange', value: '#F59E0B' },
  { id: 'black', value: '#1F2937' },
];

const DOSE_OPTIONS = [
  { id: 'morning_before', label: 'Morning (before meal)' },
  { id: 'morning_after', label: 'Morning (after meal)' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'night', label: 'Night' },
  { id: 'once', label: 'Once daily' },
  { id: 'twice', label: 'Twice daily' },
];

interface PatientPanelProps {
  user: any;
  onLogout: () => void;
}

export default function PatientPanel({ user, onLogout }: PatientPanelProps) {
  const currentTime = useLiveClock();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('patient_dark_mode');
    return saved !== null ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    localStorage.setItem('patient_dark_mode', JSON.stringify(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [medSubTab, setMedSubTab] = useState<"calendar" | "add" | "my_meds" | "settings">("calendar");
  const [selectedMedDate, setSelectedMedDate] = useState(getISTDateString());
  const [medAlarmSettings, setMedAlarmSettings] = useState({
    notificationSound: true,
    notificationSoundFile: "notification_002",
    vibration: true,
    prioritizeFullScreen: true,
    alarmSound: true,
    alarmSoundFile: "ringtone_008",
    alarmVibration: true,
    alarmDuration: "1 minute",
    snoozeTime: "5 minutes",
    repeats: "3 times"
  });
  const [historySubTab, setHistorySubTab] = useState<'appointments' | 'medicine' | 'analyst' | 'habits'>('appointments');
  const [activeCatalogue, setActiveCatalogue] = useState<'hypertension' | 'diabetes' | 'stress' | null>(null);

  const [visibleHealthMetrics, setVisibleHealthMetrics] = useState(['bp', 'sugar', 'pulse', 'weight']);
  const [workReminders, setWorkReminders] = useState([
    { id: 'w1', text: 'Pick up medical reports', priority: 1, time: '11:00 AM' },
    { id: 'w2', text: 'Renew insurance policy', priority: 3, time: '02:00 PM' },
  ]);

  const [healthScore, setHealthScore] = useState(85);
  const [aiCoachMessage, setAiCoachMessage] = useState("Great job maintaining medicine streak! Don't forget your water goal today.");
  
  const [habits, setHabits] = useState([
    { id: 'h1', name: 'Drink Water', goal: '2L', current: '1.2L', completed: false, icon: Droplets, color: 'text-blue-500', bg: 'bg-blue-50' },
    { id: 'h2', name: '20 min Walk', goal: '1 session', current: '0', completed: false, icon: Footprints, color: 'text-green-500', bg: 'bg-green-50' },
    { id: 'h3', name: 'Read Book', goal: '10 pages', current: '0', completed: false, icon: FileText, color: 'text-purple-500', bg: 'bg-purple-50' },
  ]);

  const [habitStreak, setHabitStreak] = useState(5);
  const [coins, setCoins] = useState(120);

  const [connectedDoctor, setConnectedDoctor] = useState({
    name: "Dr. Patil",
    specialty: "Cardiologist",
    status: "Active",
    lastReportDate: "10 Apr",
    adherence: 82
  });

  const [todayTasks, setTodayTasks] = useState([
    { id: 't1', title: 'Take Medicine', time: '8:00 AM', type: 'med', completed: true },
    { id: 't2', title: 'Check BP', time: '10:00 AM', type: 'action', completed: false },
    { id: 't3', title: 'Drink Water', time: '12:00 PM', type: 'habit', completed: false },
    { id: 't4', title: '20 min Walk', time: '5:00 PM', type: 'habit', completed: false },
    { id: 't5', title: 'Check Sugar', time: '8:00 PM', type: 'action', completed: false },
  ]);

  const [localError, setLocalError] = useState<string | null>(null);

  const toggleTask = (id: string) => {
    setTodayTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const tasksCompleted = todayTasks.filter(t => t.completed).length;
  const totalTasks = todayTasks.length;

  const [searchCategory, setSearchCategory] = useState("clinics");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLocation, setSearchLocation] = useState("Pune, Maharashtra");
  const [searchDepartment, setSearchDepartment] = useState("");
  const [historyMonth, setHistoryMonth] = useState(new Date().toISOString().slice(0, 7));

  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedClinic, setSelectedClinic] = useState<any>(null);
  const [bookingForm, setBookingForm] = useState({
    patientName: user.name || "",
    patientAge: "",
    patientGender: "M",
    patientPhone: "",
    patientAddress: "",
    preferredDate: getISTDateString(),
    preferredTime: ""
  });

  const [showReminderModal, setShowReminderModal] = useState(false);
  const [reminderForm, setReminderForm] = useState({
    medicineName: "",
    form: "round_tablet" as MedicineForm,
    color: "#3B82F6",
    startDate: getISTDateString(),
    endDate: getISTDateString(),
    doses: [] as string[],
    timings: ["08:00"],
    mealTime: "after" as "before" | "after" | "with",
    supervisionClinicId: "",
    photoUrl: ""
  });

  const [showLogModal, setShowLogModal] = useState(false);
  const [logForm, setLogForm] = useState({
    bp: "",
    pulse: "",
    sugar: ""
  });

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showClinicSearchModal, setShowClinicSearchModal] = useState(false);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [viewingProfile, setViewingProfile] = useState<any>(null);

  const [clinics, setClinics] = useState<any[]>([]);
  const [clinicDetails, setClinicDetails] = useState<Record<string, any>>({});
  const [reminders, setReminders] = useState<any[]>([]);
  const [healthLogs, setHealthLogs] = useState<any[]>([]);
  const [supervisionRequests, setSupervisionRequests] = useState<any[]>([]);

  const activeReminders = useMemo(() => {
    const today = getISTDateString();
    return reminders
      .filter(r => {
        // String comparison works perfectly for YYYY-MM-DD
        return today >= r.startDate && today <= r.endDate;
      })
      .sort((a, b) => {
        const timeA = a.createdAt?.toMillis?.() || a.createdAt || 0;
        const timeB = b.createdAt?.toMillis?.() || b.createdAt || 0;
        return Number(timeB) - Number(timeA); // Newest first
      });
  }, [reminders]);

  const chartData = useMemo(() => {
    return healthLogs
      .filter(log => log && log.date && typeof log.date === 'string' && log.date.startsWith(historyMonth))
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(log => ({
        date: log.date.split('-')[2] || '',
        fullDate: log.date,
        bp_sys: parseInt(log.bp?.split('/')[0] || '0') || 0,
        bp_dia: parseInt(log.bp?.split('/')[1] || '0') || 0,
        pulse: parseInt(log.pulse || '0') || 0,
        sugar: parseInt(log.sugar || '0') || 0
      }));
  }, [healthLogs, historyMonth]);

  const [appointments, setAppointments] = useState<any[]>([]);
  const [medicineHistory, setMedicineHistory] = useState<any[]>([]);
  const [familyMembers, setFamilyMembers] = useState<any[]>([]);
  const [medicalReports, setMedicalReports] = useState<any[]>([]);
  const [emergencyContacts, setEmergencyContacts] = useState<any[]>([]);
  const [reportSearchDate, setReportSearchDate] = useState("");
  const [notification, setNotification] = useState<{ show: boolean; message: string; type: 'success' | 'error' | 'info' }>({ show: false, message: "", type: 'info' });
  const [activeAlarm, setActiveAlarm] = useState<{ 
    show: boolean; 
    reminder: any; 
    timing: string; 
    type: 'pre' | 'main' | 'retry';
    retryCount: number;
    lastTriggered: number;
  } | null>(null);

  const [showAddFamilyModal, setShowAddFamilyModal] = useState(false);
  const [familyForm, setFamilyForm] = useState({
    name: "",
    relation: "",
    age: "",
    gender: "M",
    phone: ""
  });

  const [showAddReportModal, setShowAddReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({
    title: "",
    clinicName: "",
    date: getISTDateString(),
    type: "report" as "report" | "prescription",
    fileUrl: ""
  });

  const [patientDetails, setPatientDetails] = useState<any>(null);
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: "",
    age: "",
    phone: "",
    address: "",
    city: ""
  });

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || "",
        age: patientDetails?.age || "",
        phone: patientDetails?.contact_no || user.phone || "",
        address: patientDetails?.address || user.address || "",
        city: user.city || ""
      });
    }
  }, [user, patientDetails]);

  const [showAddEmergencyModal, setShowAddEmergencyModal] = useState(false);
  const [emergencyForm, setEmergencyForm] = useState({
    name: "",
    phone: "",
    type: "relative" as "doctor" | "relative"
  });

  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [audioError, setAudioError] = useState(false);
  
  const playAlarm = async () => {
    if (audioRef.current) {
      try {
        await audioRef.current.play();
      } catch (e) {
        console.warn("[Alarm] Playback failed:", e);
      }
    }
  };

  const stopAlarm = () => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch (e) {
        // Ignore pause errors
      }
    }
  };

  const sendSystemNotification = (title: string, body: string) => {
    if ("Notification" in window && Notification.permission === "granted") {
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready.then((registration) => {
            registration.showNotification(title, {
              body,
              icon: "/pwa-192x192.png",
              tag: "medicine-reminder"
            });
          }).catch(() => {
            new Notification(title, { body, icon: "/pwa-192x192.png" });
          });
        } else {
          new Notification(title, { body, icon: "/pwa-192x192.png" });
        }
      } catch (e) {
        console.error("Notification error:", e);
      }
    }
  };
  
  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotification({ show: true, message, type });
    setTimeout(() => setNotification(prev => ({ ...prev, show: false })), 3000);
  };

  useEffect(() => {
    const checkAlarms = () => {
      const now = new Date();
      const nowMs = now.getTime();
      const currentH = now.getHours().toString().padStart(2, '0');
      const currentM = now.getMinutes().toString().padStart(2, '0');
      const currentTimeStr = `${currentH}:${currentM}`;

      // 5 Minutes Ahead for Pre-Alarm
      const fiveMinLater = new Date(nowMs + 5 * 60000);
      const preH = fiveMinLater.getHours().toString().padStart(2, '0');
      const preM = fiveMinLater.getMinutes().toString().padStart(2, '0');
      const preTimeStr = `${preH}:${preM}`;

      const today = getISTDateString();

      reminders.forEach(rem => {
        const medName = rem.medicineName || rem.name;
        // Normalize time (ensure HH:mm format)
        const normalizeTime = (t: string) => {
          if (!t) return "";
          const [h, m] = t.split(':');
          return `${h.padStart(2, '0')}:${m.padStart(2, '0')}`;
        };

        const normalizedTimings = (rem.timings || []).map(normalizeTime);
        const normCurrentTime = normalizeTime(currentTimeStr);
        const normPreTime = normalizeTime(preTimeStr);

        // Main Alarm Check
        if (normalizedTimings.includes(normCurrentTime)) {
          const alreadyLogged = medicineHistory.some(h => 
            h.medicineName === medName && 
            normalizeTime(h.timing) === normCurrentTime && 
            h.date === today
          );

          if (!alreadyLogged) {
            if (!activeAlarm || (activeAlarm.reminder.id === rem.id && activeAlarm.timing === currentTimeStr && activeAlarm.type === 'pre')) {
               // Trigger main if no alarm or replacing pre-alarm
               if (!activeAlarm || nowMs - activeAlarm.lastTriggered > 30000) {
                 setActiveAlarm({ 
                   show: true, 
                   reminder: rem, 
                   timing: currentTimeStr, 
                   type: 'main', 
                   retryCount: 0, 
                   lastTriggered: nowMs 
                 });
                 playAlarm();
                 sendSystemNotification(
                   "💊 Time for Medicine!",
                   `Take your medicine: ${medName} now.`
                 );
               }
            }
          }
        }

        // Pre-Alarm Check (5 mins before)
        if (normalizedTimings.includes(normPreTime)) {
          const alreadyLogged = medicineHistory.some(h => 
            h.medicineName === medName && 
            normalizeTime(h.timing) === normPreTime && 
            h.date === today
          );

          if (!alreadyLogged && !activeAlarm) {
            setActiveAlarm({ 
              show: true, 
              reminder: rem, 
              timing: normPreTime, 
              type: 'pre', 
              retryCount: 0, 
              lastTriggered: nowMs 
            });
            sendSystemNotification(
              "🔔 Upcoming Medicine",
              `Reminder: ${medName} in 5 minutes.`
            );
          }
        }
      });

      // Retry Loop Logic (Every 1 min for 5 mins)
      if (activeAlarm && activeAlarm.type === 'main' && activeAlarm.retryCount < 5) {
        if (nowMs - activeAlarm.lastTriggered >= 60000) {
          setActiveAlarm(prev => prev ? { 
            ...prev, 
            retryCount: prev.retryCount + 1, 
            lastTriggered: nowMs 
          } : null);
          playAlarm();
        }
      } else if (activeAlarm && activeAlarm.retryCount >= 5) {
        // Mark as missed after 5 retries
        markMedicine(activeAlarm.reminder, activeAlarm.timing, 'missed');
        setActiveAlarm(null);
        stopAlarm();
        showNotification(`⚠ You missed your medicine: ${activeAlarm.reminder.medicineName || activeAlarm.reminder.name}`, "error");
      }
    };

    const interval = setInterval(checkAlarms, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, [reminders, medicineHistory, activeAlarm]);

  useEffect(() => {
    // Request notification permission
    if ("Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission();
      } else if (Notification.permission === "denied") {
        setNotification({ 
          show: true, 
          message: "Notifications are blocked. Please enable them in browser settings for medicine alarms.", 
          type: "info" 
        });
      }
    }

    // Subscriptions
    const unsubPatientDetails = onSnapshot(
      query(collection(db, 'patient_details'), where('userId', '==', user.id)),
      (snap) => {
        if (!snap.empty) {
          setPatientDetails({ id: snap.docs[0].id, ...snap.docs[0].data() });
        }
      }
    );

    const unsubClinics = firebaseService.subscribeToCollection('users', (data) => {
      setClinics(data.filter(u => u.role === 'clinic' && u.status === 'active'));
    });

    const unsubClinicDetails = firebaseService.subscribeToCollection('clinic_details', (details) => {
      const detailsMap = details.reduce((acc: any, d) => {
        acc[d.userId] = d;
        return acc;
      }, {});
      setClinicDetails(detailsMap);
    });

    const unsubReminders = onSnapshot(
      query(collection(db, 'medicine_reminders'), where('userId', '==', user.id)),
      (snap) => {
        setReminders(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => {
        console.error("Reminder error:", error);
        setLocalError("Unable to load reminders.");
      }
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'health_logs'), where('userId', '==', user.id)),
      (snap) => {
        setHealthLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'health_logs')
    );

    const unsubAppointments = onSnapshot(
      query(collection(db, 'appointments'), where('patientId', '==', user.id)),
      (snap) => {
        setAppointments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'appointments')
    );

    const unsubMedHistory = onSnapshot(
      query(collection(db, 'medicine_logs'), where('userId', '==', user.id)),
      (snap) => {
        setMedicineHistory(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'medicine_logs')
    );

    const unsubFamily = onSnapshot(
      query(collection(db, 'family_members'), where('patientId', '==', user.id)),
      (snap) => {
        setFamilyMembers(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'family_members')
    );

    const unsubReports = onSnapshot(
      query(collection(db, 'medical_reports'), where('patientId', '==', user.id)),
      (snap) => {
        setMedicalReports(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'medical_reports')
    );

    const unsubEmergency = onSnapshot(
      query(collection(db, 'emergency_contacts'), where('patientId', '==', user.id)),
      (snap) => {
        setEmergencyContacts(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'emergency_contacts')
    );

    const unsubSupervision = onSnapshot(
      query(collection(db, 'supervision_requests'), where('patientId', '==', user.id)),
      (snap) => {
        setSupervisionRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      },
      (error) => {
        console.error("Supervision error:", error);
        setLocalError("Unable to load supervision data. Please check your connection.");
      }
    );

    return () => {
      unsubPatientDetails();
      unsubClinics();
      unsubClinicDetails();
      unsubReminders();
      unsubLogs();
      unsubAppointments();
      unsubMedHistory();
      unsubFamily();
      unsubReports();
      unsubEmergency();
      unsubSupervision();
    };
  }, [user.id]);

  const filteredClinics = useMemo(() => {
    return clinics
      .map(c => ({ ...c, ...(clinicDetails[c.id] || {}) }))
      .filter(c => {
        const matchesSearch = !searchQuery || 
          c.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.doctor_name?.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesLocation = !searchLocation || c.city?.toLowerCase().includes(searchLocation.toLowerCase());
        const matchesDept = !searchDepartment || c.department === searchDepartment;
        return matchesSearch && matchesLocation && matchesDept;
      })
      .sort((a, b) => {
        const ratingA = a.rating ?? 0;
        const ratingB = b.rating ?? 0;
        return ratingB - ratingA;
      });
  }, [clinics, clinicDetails, searchQuery, searchLocation, searchDepartment]);

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClinic) return;

    try {
      const appointmentRef = await addDoc(collection(db, 'appointments'), {
        patientId: user.id,
        patientName: bookingForm.patientName,
        patientAge: bookingForm.patientAge,
        patientPhone: bookingForm.patientPhone,
        patientGender: bookingForm.patientGender,
        patientAddress: bookingForm.patientAddress,
        clinicId: selectedClinic.id,
        clinicName: selectedClinic.name,
        appointmentDate: bookingForm.preferredDate,
        appointmentTime: bookingForm.preferredTime,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      showNotification("Appointment request sent successfully! Waiting for clinic confirmation.", "success");
      setShowBookingModal(false);
      setBookingForm({
        patientName: user.name || "",
        patientAge: "",
        patientGender: "M",
        patientPhone: "",
        patientAddress: "",
        preferredDate: getISTDateString(),
        preferredTime: ""
      });
    } catch (err) {
      console.error("Error booking appointment:", err);
      showNotification("Failed to book appointment.", "error");
    }
  };

  const handleMedPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 800 * 1024) {
      showNotification("Image too large. Please select under 800KB", "error");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setReminderForm(prev => ({ ...prev, photoUrl: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderForm.medicineName) {
      showNotification("Please enter medicine name.", "error");
      return;
    }
    try {
      await addDoc(collection(db, 'medicine_reminders'), {
        userId: user.id,
        medicineName: reminderForm.medicineName,
        form: reminderForm.form,
        color: reminderForm.color,
        startDate: reminderForm.startDate,
        endDate: reminderForm.endDate,
        doses: reminderForm.doses.length > 0 ? reminderForm.doses : ["1 Dose"],
        timings: reminderForm.timings,
        mealTime: reminderForm.mealTime,
        supervisionClinicId: reminderForm.supervisionClinicId,
        photoUrl: reminderForm.photoUrl,
        createdAt: serverTimestamp()
      });

      showNotification("Medicine added successfully!", "success");
      setMedSubTab("calendar");
      setReminderForm({
        medicineName: "",
        form: "round_tablet",
        color: "#3B82F6",
        startDate: getISTDateString(),
        endDate: getISTDateString(),
        doses: [],
        timings: ["08:00"],
        mealTime: "after",
        supervisionClinicId: "",
        photoUrl: ""
      });
    } catch (err) {
      console.error("Error adding medicine:", err);
      showNotification("Failed to add medicine.", "error");
    }
  };

  const handleDeleteReminder = async (id: string) => {
    if (!window.confirm("Are you sure you want to remove this medication from your cabinet?")) return;
    try {
      await firebaseService.deleteDocument('medicine_reminders', id);
      showNotification("Medication removed", "success");
    } catch (err) {
      showNotification("Error removing medication", "error");
    }
  };

  const handleAddHealthLog = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'health_logs'), {
        userId: user.id,
        ...logForm,
        date: new Date().toISOString().split('T')[0],
        createdAt: serverTimestamp()
      });
      setShowLogModal(false);
      setLogForm({ bp: "", pulse: "", sugar: "" });
      showNotification("Health log saved", "success");
    } catch (err) {
      showNotification("Error adding log", "error");
    }
  };

  const handleAddFamilyMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'family_members'), {
        patientId: user.id,
        ...familyForm,
        createdAt: serverTimestamp()
      });
      setShowAddFamilyModal(false);
      setFamilyForm({ name: "", relation: "", age: "", gender: "M", phone: "" });
      showNotification("Family member added", "success");
    } catch (err) {
      showNotification("Error adding family member", "error");
    }
  };

  const handleDeleteFamilyMember = async (id: string) => {
    try {
      await firebaseService.deleteDocument('family_members', id);
      showNotification("Family member removed", "success");
    } catch (err) {
      showNotification("Error removing family member", "error");
    }
  };

  const handleAddReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportForm.title || !reportForm.fileUrl) {
      showNotification("Please provide a title and upload a document", "error");
      return;
    }

    try {
      console.log("[Reports] Adding new report for patient:", user.id);
      const reportData = {
        patientId: String(user.id),
        title: reportForm.title.trim(),
        clinicName: reportForm.clinicName.trim(),
        date: reportForm.date,
        type: reportForm.type,
        fileUrl: reportForm.fileUrl,
        createdAt: serverTimestamp()
      };

      const docRef = await addDoc(collection(db, 'medical_reports'), reportData);
      console.log("[Reports] Report saved successfully with ID:", docRef.id);

      setShowAddReportModal(false);
      setReportForm({ 
        title: "", 
        clinicName: "", 
        date: getISTDateString(), 
        type: "report", 
        fileUrl: "" 
      });
      showNotification(`${reportForm.type === 'report' ? 'Report' : 'Prescription'} saved successfully`, "success");
    } catch (err) {
      console.error("[Reports] Error saving report:", err);
      showNotification("Failed to save report. Please try again.", "error");
    }
  };

  const handleViewReport = (report: any) => {
    if (!report.fileUrl) return;
    
    // Check if it's a data URI (Base64)
    if (report.fileUrl.startsWith('data:')) {
      try {
        const parts = report.fileUrl.split(',');
        const contentType = parts[0].split(':')[1].split(';')[0];
        const base64 = parts[1];
        
        const binary = atob(base64);
        const array = [];
        for (let i = 0; i < binary.length; i++) {
          array.push(binary.charCodeAt(i));
        }
        const blob = new Blob([new Uint8Array(array)], { type: contentType });
        const blobUrl = URL.createObjectURL(blob);
        
        // Open the blob URL in a new tab
        const newWindow = window.open(blobUrl, '_blank');
        if (!newWindow) {
          showNotification("Please allow popups to view the report", "info");
        }
      } catch (err) {
        console.error("Error creating blob URL:", err);
        window.open(report.fileUrl, '_blank');
      }
    } else {
      window.open(report.fileUrl, '_blank');
    }
  };

  const handleDeleteReport = async (id: string) => {
    try {
      await firebaseService.deleteDocument('medical_reports', id);
      showNotification("Report removed", "success");
    } catch (err) {
      showNotification("Error removing report", "error");
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Update core user data
      await firebaseService.updateDocument('users', user.id, {
        name: profileForm.name,
        city: profileForm.city,
        updatedAt: serverTimestamp()
      });

      // Update patient details
      if (patientDetails?.id) {
        await firebaseService.updateDocument('patient_details', patientDetails.id, {
          age: profileForm.age,
          address: profileForm.address,
          contact_no: profileForm.phone,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'patient_details'), {
          userId: user.id,
          age: profileForm.age,
          address: profileForm.address,
          contact_no: profileForm.phone,
          createdAt: serverTimestamp()
        });
      }

      setShowEditProfileModal(false);
      showNotification("Profile updated successfully", "success");
    } catch (err) {
      showNotification("Error updating profile", "error");
    }
  };

  const handleAddEmergencyContact = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'emergency_contacts'), {
        patientId: user.id,
        ...emergencyForm,
        createdAt: serverTimestamp()
      });
      setShowAddEmergencyModal(false);
      setEmergencyForm({ name: "", phone: "", type: "relative" });
      showNotification("Emergency contact added", "success");
    } catch (err) {
      showNotification("Error adding emergency contact", "error");
    }
  };

  const handleDeleteEmergencyContact = async (id: string) => {
    try {
      await firebaseService.deleteDocument('emergency_contacts', id);
      showNotification("Emergency contact removed", "success");
    } catch (err) {
      showNotification("Error removing emergency contact", "error");
    }
  };

  const markMedicine = async (reminder: any, timing: string, status: 'taken' | 'missed', date: string = getISTDateString()) => {
    try {
      const existing = medicineHistory.find(h => 
        h.medicineName === (reminder.medicineName || reminder.name) && 
        h.date === date && 
        h.timing === timing
      );

      if (existing) {
        await firebaseService.updateDocument('medicine_logs', existing.id, {
          status,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'medicine_logs'), {
          userId: user.id,
          medicineName: reminder.medicineName || reminder.name,
          form: reminder.form || 'tablet',
          color: reminder.color || '#EF4444',
          dose: reminder.doses?.[0] || '1 Dose',
          timing,
          date: date,
          status,
          createdAt: serverTimestamp()
        });
      }

      if (activeAlarm && activeAlarm.reminder.id === reminder.id) {
        setActiveAlarm(null);
        stopAlarm();
      }
      showNotification(`Medicine marked as ${status}`, status === 'taken' ? "success" : "error");
    } catch (err) {
      console.error("Error marking medicine:", err);
      showNotification("Failed to update medicine status", "error");
    }
  };

  return (
    <>
      <div className={`min-h-screen transition-colors duration-300 ${darkMode ? 'bg-gray-950 text-white' : 'bg-[#F0F7FF] text-gray-900'} font-sans`}>
      {/* Top Bar */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-white/5 z-50 px-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 -ml-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg lg:hidden"
          >
            <Menu size={24} />
          </button>
          <div className="flex items-center gap-1 font-black text-xl tracking-tighter">
            <span className="text-[#1E88E5]">Care</span>
            <span className="text-[#22C55E]">bridge</span>
            <span className="text-[#EF4444]">+</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block text-right">
            <p className="text-[10px] font-black text-gray-400 uppercase leading-none mb-1">Authenticated</p>
            <p className="text-xs font-bold dark:text-gray-300">Hello, {user.name || "User"}</p>
          </div>
          
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-all"
            title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {darkMode ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} />}
          </button>

          <button 
            onClick={() => {
              playAlarm();
              showNotification("Alarm Sound Enabled!", "success");
            }}
            className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-all"
            title="Enable/Test Alarm Sound"
          >
            <Volume2 size={20} />
          </button>

          <button className="p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl relative">
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-gray-900"></span>
          </button>

          <div 
            onClick={() => setActiveTab('profile')}
            className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold overflow-hidden border-2 border-white dark:border-gray-800 cursor-pointer shadow-sm"
          >
            {user.name?.[0]?.toUpperCase() || <UserIcon size={18} />}
          </div>
        </div>
      </header>

      <div className="flex min-h-screen pt-16">
        {/* Sidebar Overlay (Mobile) */}
        <AnimatePresence>
          {isSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-60 lg:hidden"
            />
          )}
        </AnimatePresence>

        {/* Sidebar Drawer */}
        <motion.aside
          initial={false}
          animate={{ x: isSidebarOpen ? 0 : -300 }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
          className={`fixed inset-y-0 left-0 w-[280px] bg-white dark:bg-gray-950 z-70 shadow-2xl lg:translate-x-0 lg:static lg:block ${isSidebarOpen ? 'block' : 'hidden md:hidden lg:block'} border-r border-gray-100 dark:border-white/5 overflow-y-auto no-scrollbar`}
        >
          <div className="p-6 h-full flex flex-col pt-20 lg:pt-6">
            <div className="flex-1 space-y-1 overflow-y-auto no-scrollbar pr-1">
              {[
                { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
                { id: "search", icon: Calendar, label: "Appointment" },
                { id: "appointments", icon: HistoryIcon, label: "Appointment History" },
                { id: "medicine", icon: Bell, label: "Medicine Reminder" },
                { id: "my_medicine", icon: Pill, label: "My Medicine" },
                { id: "health_analyst", icon: Activity, label: "Heath anylist" },
                { id: "habits", icon: Wind, label: "Habit traker" },
                { id: "reports", icon: FileText, label: "Reports" },
                { id: "history", icon: HistoryIcon, label: "History" },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all ${
                    activeTab === item.id 
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" 
                      : "text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900/50"
                  }`}
                >
                  <item.icon size={20} />
                  <span className="text-sm">{item.label}</span>
                </button>
              ))}
            </div>

            <div className="pt-6 border-t border-gray-100 dark:border-white/5">
              <button 
                onClick={onLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
              >
                <LogOut size={20} />
                <span className="text-sm">Log out</span>
              </button>
            </div>
          </div>
        </motion.aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 max-h-[calc(100vh-64px)] overflow-y-auto custom-scrollbar relative pb-24 lg:pb-8">
          <div className="p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              {activeTab === "dashboard" && (
                <motion.div
                  key="dashboard-tab"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8 pb-32"
                >
                  {/* Top Health Catalogues */}
                  <section className="overflow-x-auto no-scrollbar pb-2">
                    <div className="flex gap-4 min-w-max px-2">
                      {[
                        { id: 'hypertension', title: 'Hypertension', desc: 'Blood Pressure Guide', icon: Heart, color: 'bg-blue-600', img: 'https://picsum.photos/seed/elderly-couple-sitting-garden-bench/800/600' },
                        { id: 'diabetes', title: 'Diabetic Life', desc: 'Sugar & Diet Management', icon: Droplets, color: 'bg-orange-500', img: 'https://picsum.photos/seed/sugar/300/400' },
                        { id: 'stress', title: 'Stress Free', desc: 'Mental Flow & Calm', icon: Brain, color: 'bg-indigo-600', img: 'https://picsum.photos/seed/stress/300/400' }
                      ].map((cat) => (
                        <motion.button
                          key={cat.id}
                          whileHover={{ y: -5 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setActiveCatalogue(cat.id as any)}
                          className="w-48 h-64 rounded-[32px] overflow-hidden relative group shadow-xl"
                        >
                          <img src={cat.img} alt={cat.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                          <div className={`absolute inset-0 ${cat.color} opacity-40 mix-blend-multiply`}></div>
                          <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent p-6 flex flex-col justify-end text-left">
                            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center mb-4 border border-white/30">
                              <cat.icon className="text-white" size={20} />
                            </div>
                            <h3 className="text-white text-lg font-black leading-tight">{cat.title}</h3>
                            <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mt-1">{cat.desc}</p>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </section>

                  {/* 1) Health Score + AI Coach */}
                  <section className="bg-white dark:bg-gray-900 rounded-[40px] p-8 shadow-2xl shadow-blue-50 dark:shadow-none border border-blue-50 dark:border-white/5 relative overflow-hidden">
                    <div className="absolute -top-20 -right-20 w-64 h-64 bg-blue-100/50 dark:bg-blue-900/10 rounded-full blur-3xl"></div>
                    
                    <div className="flex items-start justify-between relative z-10">
                      <div className="space-y-4">
                        <h3 className="text-xs font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest flex items-center gap-2">
                          <HighEnergyIcon size={14} /> Health Score
                        </h3>
                        <div className="flex items-baseline gap-2">
                          <span className="text-6xl font-black">{healthScore}</span>
                          <span className="text-gray-400 font-bold">/100</span>
                        </div>
                        <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-4 py-2 rounded-2xl w-fit">
                          <ChevronUp size={16} />
                          <span className="text-sm font-black">+4% from last week</span>
                        </div>
                      </div>
                      <div className="w-32 h-32 relative">
                        <svg className="w-full h-full" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="45" fill="none" className="stroke-gray-100 dark:stroke-gray-800" strokeWidth="10" />
                          <motion.circle
                            cx="50"
                            cy="50"
                            r="45"
                            fill="none"
                            className="stroke-blue-600"
                            strokeWidth="10"
                            strokeDasharray={283}
                            initial={{ strokeDashoffset: 283 }}
                            animate={{ strokeDashoffset: 283 - (283 * healthScore) / 100 }}
                            transition={{ duration: 1.5, ease: "easeOut" }}
                            strokeLinecap="round"
                            transform="rotate(-90 50 50)"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Heart className="text-blue-600 animate-pulse" size={32} />
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-8 p-6 bg-blue-50 dark:bg-blue-900/20 rounded-3xl flex gap-4 items-center relative group">
                      <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-200 dark:shadow-none">
                        <Brain size={24} />
                      </div>
                      <p className="text-xs font-bold text-blue-800 dark:text-blue-300 leading-relaxed italic">
                        "{aiCoachMessage}"
                      </p>
                      <div className="absolute top-2 right-4 text-[10px] font-black text-blue-400 opacity-40 uppercase tracking-widest">AI Coach</div>
                    </div>
                  </section>

                  {/* 2) Today's Health Analyst (Inputs) */}
                  <section>
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h3 className="text-xl font-black tracking-tight">Today's Health Analyst</h3>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Daily Vitals Check</p>
                      </div>
                      <button 
                        onClick={() => {
                          const metric = prompt("Enter new metric name (e.g. Temperature, BMI, Sleep):");
                          if (metric) setVisibleHealthMetrics([...visibleHealthMetrics, metric.toLowerCase()]);
                        }}
                        className="text-blue-600 text-[10px] font-black uppercase tracking-widest bg-blue-50 dark:bg-blue-900/30 px-5 py-2.5 rounded-full border border-blue-100 dark:border-white/5 active:scale-95 transition-all"
                      >
                        + Add Analyst
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      {visibleHealthMetrics.map((m) => {
                        const isMain = ['bp', 'sugar', 'pulse', 'weight'].includes(m);
                        return (
                          <div key={m} className="bg-white dark:bg-gray-800 p-6 rounded-[32px] shadow-sm border border-gray-50 dark:border-white/5 group relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500/5 rounded-full -mr-8 -mt-8"></div>
                            <button 
                              onClick={() => setVisibleHealthMetrics(visibleHealthMetrics.filter(v => v !== m))}
                              className="absolute top-4 right-4 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all z-10"
                            >
                              <X size={14} />
                            </button>
                            <div className="flex items-center gap-3 mb-4 relative z-10">
                              <div className={`p-3 rounded-2xl ${
                                m === 'bp' ? 'bg-red-50 text-red-500' : 
                                m === 'sugar' ? 'bg-orange-50 text-orange-500' : 
                                m === 'pulse' ? 'bg-blue-50 text-blue-500' : 
                                'bg-green-50 text-green-500'
                              }`}>
                                {m === 'bp' ? <Heart size={18} /> : m === 'sugar' ? <Droplet size={18} /> : m === 'pulse' ? <Activity size={18} /> : <WeightIcon size={18} />}
                              </div>
                              <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{m}</span>
                            </div>
                            <div className="flex items-end gap-2 relative z-10">
                              <input 
                                type="text" 
                                placeholder="--"
                                className="w-full bg-gray-50 dark:bg-gray-900/50 border-none rounded-2xl px-5 py-4 text-xl font-black placeholder:text-gray-300 outline-none focus:ring-2 ring-blue-500/20"
                              />
                              <span className="text-[10px] font-bold text-gray-400 uppercase mb-4">
                                {m === 'bp' ? 'mmHg' : m === 'sugar' ? 'mg/dL' : m === 'pulse' ? 'bpm' : 'kg'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* 3) Habit Tracker */}
                  <section>
                    <div className="flex items-center justify-between mb-6 px-1">
                      <div>
                        <h3 className="text-xl font-black tracking-tight">Habit Tracker</h3>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Build Your Best Self</p>
                      </div>
                      <button 
                        onClick={() => {
                          const name = prompt("Enter habit name (e.g. Read 10 min, Meditation):");
                          if (name) setHabits(prev => [...prev, { id: Math.random().toString(), name, goal: '1 session', current: '0', completed: false, icon: Star, color: 'text-yellow-500', bg: 'bg-yellow-50' }]);
                        }}
                        className="w-10 h-10 bg-white dark:bg-gray-800 text-blue-600 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center active:scale-95 transition-all"
                      >
                        <Plus size={20} />
                      </button>
                    </div>
                    <div className="space-y-3">
                      {habits.map((habit) => (
                        <motion.div 
                          key={habit.id}
                          whileTap={{ scale: 0.98 }}
                          className="flex items-center justify-between bg-white dark:bg-gray-800 p-5 rounded-[28px] shadow-sm border border-gray-50 dark:border-white/5 group"
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-2xl ${habit.bg} ${habit.color} flex items-center justify-center`}>
                              {typeof habit.icon === 'string' ? <span>{habit.icon}</span> : <habit.icon size={22} />}
                            </div>
                            <div>
                              <p className={`text-sm font-black transition-all ${habit.completed ? 'text-gray-400 line-through' : ''}`}>{habit.name}</p>
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{habit.goal} Goal</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setHabits(prev => prev.filter(h => h.id !== habit.id))}
                              className="w-10 h-10 text-gray-200 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center"
                            >
                              <Trash2 size={16} />
                            </button>
                            <button
                              onClick={() => setHabits(prev => prev.map(h => h.id === habit.id ? { ...h, completed: !h.completed } : h))}
                              className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all ${
                                habit.completed ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200 animate-bounce-once" : "bg-gray-50 dark:bg-gray-900 border-gray-100 dark:border-white/5 text-gray-300"
                              }`}
                            >
                              {habit.completed ? <Check size={20} /> : <Check size={20} className="opacity-30" />}
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </section>

                  {/* Medicine Reminders Dashboard List */}
                  <section className="bg-white dark:bg-gray-900 p-8 rounded-[40px] border border-gray-100 dark:border-white/5 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-500">
                      <BriefcaseMedical size={100} />
                    </div>
                    <div className="flex items-center justify-between mb-6 relative z-10">
                      <div>
                        <h3 className="text-xl font-black tracking-tight dark:text-white">Active Medicine Reminders</h3>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Don't miss a beat</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button 
                          onClick={async () => {
                            if (audioRef.current) {
                              try {
                                await audioRef.current.play();
                                audioRef.current.pause();
                                audioRef.current.currentTime = 0;
                                setNotification({ show: true, message: "Audio Alarm System Activated!", type: "success" });
                              } catch (err) {
                                console.error("Audio activation failed:", err);
                              }
                            }
                          }}
                          className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
                        >
                          <Volume2 size={14} /> Enable Audio
                        </button>
                        <button 
                          onClick={() => setActiveTab("medicine")}
                          className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase tracking-widest flex items-center gap-1"
                        >
                          View All <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-4 relative z-10">
                      {activeReminders.slice(0, 3).map((rem: any) => (
                        <div key={rem.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-white/5 hover:scale-[1.01] transition-transform">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center shadow-inner" style={{ backgroundColor: `${rem.color}15`, color: rem.color }}>
                              <Pill size={24} />
                            </div>
                            <div>
                              <p className="text-sm font-black dark:text-white uppercase tracking-tight">{rem.medicineName || rem.name}</p>
                              <div className="flex gap-2 mt-1">
                                <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/40 px-2 py-0.5 rounded-full uppercase">{rem.mealTime || 'after'} meal</span>
                                {rem.timings.slice(0, 3).map((t: string, idx: number) => (
                                  <span key={idx} className="text-[9px] font-bold text-gray-500 dark:text-gray-400 bg-white dark:bg-black/40 px-2 py-0.5 rounded-full border border-gray-100 dark:border-white/10">{t}</span>
                                ))}
                              </div>
                            </div>
                          </div>
                          <div className={`w-2 h-2 rounded-full animate-pulse shadow-lg`} style={{ backgroundColor: rem.color, boxShadow: `0 0 8px ${rem.color}` }}></div>
                        </div>
                      ))}
                      {activeReminders.length === 0 && (
                        <div className="text-center py-10 opacity-30 border-2 border-dashed border-gray-200 dark:border-white/10 rounded-[30px]">
                          <BriefcaseMedical className="mx-auto mb-2" size={32} />
                          <p className="text-[10px] font-black uppercase tracking-widest dark:text-gray-400">No Active Reminders</p>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Search Professional Care */}
                  <section>
                    <div className="flex items-center justify-between mb-6 px-1">
                      <div>
                        <h3 className="text-xl font-black tracking-tight">Search Professional Care</h3>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Verified Healthcare Services</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { id: 'clinic', label: 'Search Clinic', sub: 'Find nearby centers', icon: Hospital, color: 'bg-blue-50 text-blue-600', img: 'https://cdn-icons-png.flaticon.com/512/3063/3063176.png' },
                        { id: 'caretaker', label: 'Caretaker', sub: 'Home health aid', icon: HeartHandshake, color: 'bg-green-50 text-green-600' },
                        { id: 'staff', label: 'Staff Agency', sub: 'Nursing & Staff', icon: BriefcaseMedical, color: 'bg-orange-50 text-orange-600' },
                      ].map((item) => (
                        <motion.button
                          key={item.id}
                          whileHover={{ y: -5, scale: 1.02 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            if (item.id === 'clinic') setShowClinicSearchModal(true);
                          }}
                          className="bg-white dark:bg-gray-800 p-4 py-6 rounded-[32px] border border-gray-50 dark:border-white/5 shadow-sm flex flex-col items-center gap-3 transition-all group"
                        >
                          <motion.div 
                            animate={{ y: [0, -3, 0] }}
                            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                            className={`w-14 h-14 ${item.color} rounded-2xl flex items-center justify-center shadow-lg group-hover:rotate-6 transition-transform overflow-hidden p-2`}
                          >
                            {item.img ? (
                                <img src={item.img} alt={item.label} className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                            ) : (
                                <item.icon size={28} />
                            )}
                          </motion.div>
                          <div className="text-center">
                            <span className="text-[11px] font-black block leading-tight dark:text-gray-200">{item.label}</span>
                            <span className="text-[8px] font-bold text-gray-400 uppercase tracking-tight block mt-0.5">{item.sub}</span>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </section>

                  {/* 4) Today's Reminders (Important Work) */}
                  <section className="bg-linear-to-br from-blue-600 to-blue-800 rounded-[40px] p-8 text-white relative overflow-hidden shadow-2xl shadow-blue-200">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl opacity-50"></div>
                    <div className="flex items-center justify-between mb-8 relative z-10">
                      <div>
                        <h3 className="text-2xl font-black">Important Work</h3>
                        <p className="text-blue-100/60 text-[10px] font-bold uppercase tracking-widest mt-1">Today's Reminders</p>
                      </div>
                      <button 
                        onClick={() => {
                          const text = prompt("Task description:");
                          const priority = parseInt(prompt("Priority (1=High, 2=Med, 3=Low):") || "3");
                          const time = prompt("Time (e.g. 11:30 AM):") || "Now";
                          if (text) setWorkReminders(prev => [...prev, { id: Date.now().toString(), text, priority, time }]);
                        }}
                        className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/20 active:scale-95 transition-all"
                      >
                        <Plus size={24} />
                      </button>
                    </div>
                    <div className="space-y-4 relative z-10">
                      {workReminders.sort((a,b) => a.priority - b.priority).map((work) => (
                        <motion.div 
                          key={work.id} 
                          layout
                          className="bg-white/10 backdrop-blur-xl border border-white/20 p-5 rounded-[28px] flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xs font-black shadow-lg ${
                              work.priority === 1 ? 'bg-red-500 text-white' : 
                              work.priority === 2 ? 'bg-orange-500 text-white' : 
                              'bg-white/20 text-blue-100'
                            }`}>
                              {work.priority}
                            </div>
                            <div>
                              <p className="text-sm font-extrabold leading-tight">{work.text}</p>
                              <p className="text-[10px] font-bold text-white/50 flex items-center gap-1 mt-1 uppercase tracking-widest">
                                <Clock size={10} /> {work.time}
                              </p>
                            </div>
                          </div>
                          <button 
                            onClick={() => setWorkReminders(prev => prev.filter(w => w.id !== work.id))}
                            className="opacity-0 group-hover:opacity-100 p-2 text-white/50 hover:text-white transition-all transform hover:scale-110"
                          >
                            <X size={18} />
                          </button>
                        </motion.div>
                      ))}
                      {workReminders.length === 0 && (
                        <div className="text-center py-10 opacity-40 border-2 border-dashed border-white/20 rounded-[32px]">
                          <ListTodo className="mx-auto mb-2" size={32} />
                          <p className="text-[10px] font-black uppercase tracking-widest">Clear Schedule for Today</p>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* 5) Appointments Visual (Prev & Next) */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Next Appointment */}
                    <div 
                      onClick={() => setActiveTab('appointments')}
                      className="bg-white dark:bg-gray-800 p-8 rounded-[40px] border border-gray-100 dark:border-white/5 shadow-sm relative overflow-hidden group cursor-pointer"
                    >
                      <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-100/30 dark:bg-blue-900/10 rounded-full blur-2xl group-hover:scale-110 transition-transform"></div>
                      <div className="flex items-center justify-between mb-6">
                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Next Appointment</h4>
                        <div className="w-8 h-8 bg-blue-50 dark:bg-blue-900/30 rounded-xl flex items-center justify-center text-blue-600">
                          <CheckCircle2 size={16} />
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/40 rounded-3xl flex items-center justify-center text-blue-600 shadow-xl shadow-blue-100/50">
                          <Calendar size={32} />
                        </div>
                        {appointments.filter(a => a.status === 'confirmed' || a.status === 'pending').sort((a,b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())[0] ? (
                          (() => {
                            const nextApt = appointments
                              .filter(a => a.status === 'confirmed' || a.status === 'pending')
                              .sort((a,b) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())[0];
                            return (
                              <div>
                                <p className="text-lg font-black leading-none mb-2">{nextApt.clinicName}</p>
                                <p className="text-xs font-bold text-blue-600 uppercase tracking-tight">
                                  {nextApt.appointmentDate}, {nextApt.appointmentTime || "TBD"}
                                </p>
                                <p className={`text-[10px] font-bold mt-2 uppercase ${nextApt.status === 'confirmed' ? 'text-green-500' : 'text-amber-500'}`}>
                                  Status: {nextApt.status}
                                </p>
                              </div>
                            );
                          })()
                        ) : (
                          <div>
                            <p className="text-lg font-black leading-none mb-2">No Upcoming</p>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-tight">Book one now</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div 
                      onClick={() => setActiveTab('history')}
                      className="bg-gray-50 dark:bg-gray-900 p-8 rounded-[40px] border border-gray-100 dark:border-white/5 relative overflow-hidden group cursor-pointer"
                    >
                      <div className="flex items-center justify-between mb-6">
                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Recent Visits</h4>
                        <HistoryIcon size={16} className="text-gray-400" />
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 bg-gray-200 dark:bg-gray-800 rounded-3xl flex items-center justify-center text-gray-500 shadow-md">
                          <HistoryIcon size={32} />
                        </div>
                        {appointments.filter(a => a.status === 'completed').sort((a,b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())[0] ? (
                          (() => {
                            const lastApt = appointments
                              .filter(a => a.status === 'completed')
                              .sort((a,b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())[0];
                            return (
                              <div>
                                <p className="text-lg font-black leading-none mb-2 text-gray-600">{lastApt.clinicName}</p>
                                <p className="text-xs font-bold text-gray-500 uppercase tracking-tight">{lastApt.appointmentDate}</p>
                                <p className="text-[10px] font-bold text-gray-400 mt-2">Previous Consultation</p>
                              </div>
                            );
                          })()
                        ) : (
                          <div>
                            <p className="text-lg font-black leading-none mb-2 text-gray-600">No History</p>
                            <p className="text-xs font-bold text-gray-500 uppercase tracking-tight">Complete a visit first</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                </motion.div>
              )}

          {activeTab === "search" && (
            <motion.div
              key="search-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-teal-50">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="relative md:col-span-3">
                    <MapPin size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input 
                      type="text" 
                      placeholder="Location..." 
                      value={searchLocation}
                      onChange={(e) => setSearchLocation(e.target.value)}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-sm outline-none"
                    />
                  </div>
                  {searchCategory === 'clinics' && (
                    <select 
                      value={searchDepartment}
                      onChange={(e) => setSearchDepartment(e.target.value)}
                      className="w-full px-4 py-3 bg-gray-50 border-none rounded-xl font-bold text-sm outline-hidden"
                    >
                      <option value="">All Departments</option>
                      <option value="Dental">Dental</option>
                      <option value="Dermatologist">Dermatologist</option>
                      <option value="Gynecology">Gynecology</option>
                      <option value="Medicine">Medicine</option>
                      <option value="Ayurvedic">Ayurvedic</option>
                      <option value="Homeopathic">Homeopathic</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="space-y-6">
                <h3 className="text-lg font-extrabold text-blue-900 uppercase tracking-wider">Recommended {searchCategory}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {filteredClinics.map((clinic) => (
                    <div key={clinic.id} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 hover:shadow-md transition-all">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                            <UserIcon size={24} />
                          </div>
                          <div>
                            <h4 className="font-extrabold text-gray-900">{clinic.name}</h4>
                            <p className="text-blue-500 text-[10px] font-bold uppercase tracking-wider">Dr. {clinic.doctor_name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 bg-yellow-50 text-yellow-600 px-2 py-1 rounded-lg text-[10px] font-bold">
                          <Star size={12} fill="currentColor" /> {clinic.rating || 5.0}
                        </div>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-xs text-gray-500 font-bold">
                          <MapPin size={14} className="text-red-500" /> {clinic.address}, {clinic.city}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500 font-bold">
                          <Clock size={14} className="text-blue-600" /> {clinic.timing || "10:00 AM - 08:00 PM"}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-500 font-bold">
                          <Zap size={14} className="text-orange-500" /> Fees: ₹{clinic.fees || "200"}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button 
                          onClick={() => { setViewingProfile(clinic); setShowProfileModal(true); }}
                          className="flex-1 bg-gray-50 text-gray-600 font-bold py-2 rounded-xl text-xs hover:bg-gray-100 transition-all border border-gray-100"
                        >
                          View Profile
                        </button>
                        <button 
                          onClick={() => { setSelectedClinic(clinic); setShowBookingModal(true); }}
                          className="flex-1 bg-blue-600 text-white font-bold py-2 rounded-xl text-xs hover:bg-blue-700 transition-all shadow-sm"
                        >
                          Book Appointment
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "medicine" && (
            <motion.div
              key="medicine-tab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 pb-40"
            >
              {/* Medicine Sub-Navigation */}
              <div className="flex items-center justify-between bg-white dark:bg-gray-900 p-2 rounded-[28px] border border-gray-100 dark:border-white/5 shadow-xs">
                {[
                  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
                  { id: 'my_meds', label: 'My Meds', icon: Pill },
                  { id: 'add', label: 'Add', icon: PlusIcon },
                  { id: 'settings', label: 'Settings', icon: Settings }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setMedSubTab(tab.id as any)}
                    className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-2xl transition-all ${
                      medSubTab === tab.id ? "bg-blue-600 text-white shadow-lg shadow-blue-200" : "text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                    }`}
                  >
                    <tab.icon size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest">{tab.label}</span>
                  </button>
                ))}
              </div>

              {medSubTab === "calendar" && (
                <div className="space-y-6">
                  {/* Date Selector */}
                  <div className="flex justify-between items-center bg-white dark:bg-gray-900 p-6 rounded-[32px] border border-gray-100 dark:border-white/5 shadow-xs overflow-x-auto no-scrollbar">
                    <div className="flex gap-4">
                      {Array.from({ length: 7 }).map((_, i) => {
                        const date = new Date();
                        date.setDate(date.getDate() - 2 + i);
                        const isToday = i === 2;
                        const isSelected = selectedMedDate === date.toISOString().slice(0, 10);
                        return (
                          <button
                            key={i}
                            onClick={() => setSelectedMedDate(date.toISOString().slice(0, 10))}
                            className={`flex flex-col items-center gap-1 min-w-[50px] p-3 rounded-2xl transition-all ${
                              isSelected ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-50 dark:bg-gray-800/50 text-gray-500'
                            }`}
                          >
                            <span className="text-[10px] font-bold uppercase">{date.toLocaleDateString('en-US', { weekday: 'short' })}</span>
                            <span className="text-lg font-black">{date.getDate()}</span>
                            {isToday && <div className="w-1 h-1 bg-current rounded-full mt-1"></div>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Timeline View */}
                  <div className="bg-white dark:bg-gray-900 p-8 rounded-[40px] border border-gray-100 dark:border-white/5 shadow-xs">
                    <div className="space-y-8 relative">
                      {/* Vertical line */}
                      <div className="absolute left-6 top-2 bottom-2 w-px bg-gray-100 dark:bg-white/5"></div>

                      {Array.from({ length: 24 }).map((_, hour) => {
                        const timeStr = `${hour.toString().padStart(2, '0')}:00`;
                        const hourDoses = reminders.flatMap(r => 
                          r.timings.filter(t => t.startsWith(hour.toString().padStart(2, '0'))).map(t => ({ ...r, timing: t }))
                        );

                        if (hourDoses.length === 0 && hour % 4 !== 0) return null;

                        return (
                          <div key={hour} className="flex gap-6 items-start relative z-10">
                            <span className="text-[10px] font-black text-gray-400 w-12 pt-1">{timeStr}</span>
                            <div className="flex-1 space-y-3">
                              {hourDoses.map((dose: any, idx: number) => {
                                const isTaken = medicineHistory.some(h => 
                                  h.medicineName === dose.medicineName && 
                                  h.timing === dose.timing && 
                                  h.date === selectedMedDate && 
                                  h.status === 'taken'
                                );

                                return (
                                  <div 
                                    key={`${dose.id}-${idx}`} 
                                    className={`p-5 rounded-3xl border transition-all flex items-center justify-between ${
                                      isTaken ? 'bg-green-50/50 border-green-100' : 'bg-white border-gray-100 dark:bg-gray-800/50 dark:border-white/5'
                                    }`}
                                  >
                                    <div className="flex items-center gap-4">
                                      <div 
                                        className="w-12 h-12 rounded-2xl flex items-center justify-center border-2 border-white dark:border-gray-900"
                                        style={{ backgroundColor: `${dose.color}15`, color: dose.color }}
                                      >
                                        <Pill size={24} />
                                      </div>
                                      <div>
                                        <h4 className="text-sm font-black dark:text-white capitalize">{dose.medicineName}</h4>
                                        <p className="text-[10px] font-bold text-gray-400 uppercase">{dose.timing}</p>
                                      </div>
                                    </div>
                                    <button 
                                      onClick={() => markMedicine(dose, dose.timing, isTaken ? 'missed' : 'taken', selectedMedDate)}
                                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase flex items-center gap-2 transition-all ${
                                        isTaken ? 'bg-green-600 text-white' : 'bg-blue-50 text-blue-600'
                                      }`}
                                    >
                                      {isTaken ? <CheckCircle2 size={14} /> : null}
                                      {isTaken ? 'Taken' : 'Mark Taken'}
                                    </button>
                                  </div>
                                );
                              })}
                              {hourDoses.length === 0 && (
                                <div className="h-px bg-gray-50 dark:bg-white/5 w-full mt-2"></div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {medSubTab === "my_meds" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between px-2">
                    <h3 className="text-xl font-black text-gray-900 dark:text-white">Medicine Cabinet</h3>
                    <button 
                      onClick={() => setMedSubTab("add")}
                      className="text-[10px] font-black text-blue-600 uppercase tracking-widest"
                    >
                      + Add New
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {reminders.map((rem: any) => (
                      <div key={rem.id} className="bg-white dark:bg-gray-900 p-6 rounded-[32px] border border-gray-100 dark:border-white/5 shadow-xs relative group overflow-hidden">
                        <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-all">
                          <button onClick={() => handleDeleteReminder(rem.id)} className="p-2 text-gray-300 hover:text-red-500"><Trash2 size={16} /></button>
                        </div>
                        <div className="flex items-start gap-4 mb-4">
                          <div 
                            className="w-14 h-14 rounded-2xl flex items-center justify-center border-2 border-white dark:border-gray-900 shadow-sm"
                            style={{ backgroundColor: `${rem.color}15`, color: rem.color }}
                          >
                            {(() => {
                              const formObj = MEDICINE_FORMS.find(f => f.id === rem.form);
                              const Icon = formObj ? formObj.icon : Pill;
                              return <Icon size={28} />;
                            })()}
                          </div>
                          <div>
                            <h4 className="text-lg font-black dark:text-white">{rem.medicineName}</h4>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{rem.form.replace('_', ' ')}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {rem.timings.map((t: string, i: number) => (
                            <span key={i} className="text-[9px] font-black bg-gray-50 dark:bg-gray-800 text-gray-500 px-3 py-1 rounded-full uppercase">{t}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                    {reminders.length === 0 && (
                      <div className="col-span-full py-20 text-center bg-gray-50/50 dark:bg-gray-800/30 rounded-[32px] border-2 border-dashed border-gray-100 dark:border-white/5">
                        <Pill size={48} className="mx-auto text-gray-200 mb-4" />
                        <p className="text-sm font-bold text-gray-400">Your cabinet is empty</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {medSubTab === "add" && (
                <div className="bg-white dark:bg-gray-900 p-8 rounded-[40px] border border-gray-100 dark:border-white/5 shadow-sm space-y-8">
                  <div className="flex items-center gap-4">
                    <button onClick={() => setMedSubTab("calendar")} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ArrowLeft size={18} /></button>
                    <h3 className="text-2xl font-black text-gray-900 dark:text-white">Add Medication</h3>
                  </div>

                  <form onSubmit={handleAddReminder} className="space-y-8">
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Medicine Name</label>
                        <input 
                          type="text" 
                          placeholder="Search or type name..."
                          value={reminderForm.medicineName}
                          onChange={(e) => setReminderForm({ ...reminderForm, medicineName: e.target.value })}
                          className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-none font-bold outline-none focus:ring-2 ring-blue-500/20"
                          required
                        />
                      </div>

                       <div className="space-y-4">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Medicine Photo</label>
                        <div className="relative group">
                          {reminderForm.photoUrl ? (
                            <div className="relative w-full aspect-video rounded-3xl overflow-hidden shadow-sm border border-gray-100 dark:border-white/5">
                              <img src={reminderForm.photoUrl} className="w-full h-full object-cover" alt="Medicine" referrerPolicy="no-referrer" />
                              <button 
                                type="button"
                                onClick={() => setReminderForm({ ...reminderForm, photoUrl: "" })}
                                className="absolute top-4 right-4 p-3 bg-red-500 text-white rounded-2xl shadow-xl hover:scale-110 active:scale-95 transition-all"
                              >
                                <X size={20} />
                              </button>
                            </div>
                          ) : (
                            <label className="flex flex-col items-center justify-center w-full aspect-video rounded-[32px] border-2 border-dashed border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/20 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800/40 transition-all group">
                              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                <div className="w-16 h-16 bg-white dark:bg-gray-800 rounded-2xl shadow-sm flex items-center justify-center text-gray-400 group-hover:scale-110 transition-all mb-4">
                                  <Camera size={32} />
                                </div>
                                <p className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-tighter">Click to Take Photo</p>
                                <p className="text-[10px] font-bold text-gray-400 mt-1 uppercase tracking-widest">Supports Camera & Gallery</p>
                              </div>
                              <input 
                                type="file" 
                                className="hidden" 
                                accept="image/*" 
                                capture="environment"
                                onChange={handleMedPhotoChange} 
                              />
                            </label>
                          )}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Shape / Form</label>
                        <div className="grid grid-cols-1 gap-3 max-h-80 overflow-y-auto no-scrollbar pr-2">
                          {MEDICINE_FORMS.map((form) => {
                            const Icon = form.icon;
                            const isSelected = reminderForm.form === form.id;
                            return (
                              <button
                                key={form.id}
                                type="button"
                                onClick={() => setReminderForm({ ...reminderForm, form: form.id as MedicineForm })}
                                className={`flex items-center gap-4 p-4 rounded-2xl border-2 transition-all ${
                                  isSelected ? "bg-blue-50 border-blue-200" : "bg-gray-50 border-transparent"
                                }`}
                              >
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isSelected ? 'bg-blue-600 text-white' : 'bg-white text-blue-600 shadow-sm'}`}>
                                  <Icon size={24} />
                                </div>
                                <span className={`text-sm font-black ${isSelected ? "text-blue-900" : "text-gray-500"}`}>{form.label}</span>
                                {isSelected && <CheckCircle2 size={18} className="ml-auto text-blue-600" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-4">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Color Identifier</label>
                        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                          {MEDICINE_COLORS.map((color) => (
                            <button
                              key={color.id}
                              type="button"
                              onClick={() => setReminderForm({ ...reminderForm, color: color.value })}
                              className={`w-12 h-12 rounded-full border-4 shrink-0 transition-all ${
                                reminderForm.color === color.value ? "border-blue-600 scale-110 shadow-lg" : "border-white dark:border-gray-800"
                              }`}
                              style={{ backgroundColor: color.value }}
                            ></button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Time</label>
                          <input 
                            type="time" 
                            value={reminderForm.timings[0]}
                            onChange={(e) => setReminderForm({ ...reminderForm, timings: [e.target.value] })}
                            className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-none font-bold outline-none"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Meal</label>
                          <select 
                            value={reminderForm.mealTime}
                            onChange={(e) => setReminderForm({ ...reminderForm, mealTime: e.target.value as any })}
                            className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border-none font-bold outline-none"
                          >
                            <option value="after">After Meal</option>
                            <option value="before">Before Meal</option>
                            <option value="with">With Meal</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <button 
                      type="submit"
                      className="w-full py-5 bg-blue-600 text-white rounded-[28px] text-lg font-black shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all"
                    >
                      Save Medication
                    </button>
                  </form>
                </div>
              )}

              {medSubTab === "settings" && (
                <div className="bg-white dark:bg-gray-900 p-8 rounded-[40px] border border-gray-100 dark:border-white/5 shadow-sm space-y-10">
                  <div className="flex items-center gap-4">
                    <button onClick={() => setMedSubTab("calendar")} className="p-2 bg-gray-50 dark:bg-gray-800 rounded-xl text-gray-400"><ArrowLeft size={18} /></button>
                    <h3 className="text-2xl font-black text-gray-900 dark:text-white">Alarms & Notifications</h3>
                  </div>

                  <section className="space-y-6">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Notification Setting</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-3xl">
                        <div>
                          <p className="text-sm font-black dark:text-white">Notification Sound</p>
                          <p className="text-[10px] font-bold text-gray-400">{medAlarmSettings.notificationSoundFile}</p>
                        </div>
                        <button 
                          onClick={() => setMedAlarmSettings(prev => ({ ...prev, notificationSound: !prev.notificationSound }))}
                          className={`w-14 h-8 rounded-full transition-all relative ${medAlarmSettings.notificationSound ? 'bg-green-500' : 'bg-gray-200'}`}
                        >
                          <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${medAlarmSettings.notificationSound ? 'left-7' : 'left-1'}`}></div>
                        </button>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-3xl">
                        <p className="text-sm font-black dark:text-white">Vibration</p>
                        <button 
                          onClick={() => setMedAlarmSettings(prev => ({ ...prev, vibration: !prev.vibration }))}
                          className={`w-14 h-8 rounded-full transition-all relative ${medAlarmSettings.vibration ? 'bg-green-500' : 'bg-gray-200'}`}
                        >
                          <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${medAlarmSettings.vibration ? 'left-7' : 'left-1'}`}></div>
                        </button>
                      </div>
                    </div>
                  </section>

                  <section className="space-y-6">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Full Screen Alarms Setting</h4>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-3xl">
                        <p className="text-sm font-black dark:text-white">Prioritize Full-screen</p>
                        <button 
                          onClick={() => setMedAlarmSettings(prev => ({ ...prev, prioritizeFullScreen: !prev.prioritizeFullScreen }))}
                          className={`w-14 h-8 rounded-full transition-all relative ${medAlarmSettings.prioritizeFullScreen ? 'bg-green-500' : 'bg-gray-200'}`}
                        >
                          <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${medAlarmSettings.prioritizeFullScreen ? 'left-7' : 'left-1'}`}></div>
                        </button>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-3xl">
                        <div>
                          <p className="text-sm font-black dark:text-white">Alarm Sound</p>
                          <p className="text-[10px] font-bold text-gray-400">{medAlarmSettings.alarmSoundFile}</p>
                        </div>
                        <button 
                          onClick={() => setMedAlarmSettings(prev => ({ ...prev, alarmSound: !prev.alarmSound }))}
                          className={`w-14 h-8 rounded-full transition-all relative ${medAlarmSettings.alarmSound ? 'bg-green-500' : 'bg-gray-200'}`}
                        >
                          <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${medAlarmSettings.alarmSound ? 'left-7' : 'left-1'}`}></div>
                        </button>
                      </div>
                      <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800/50 rounded-3xl">
                        <p className="text-sm font-black dark:text-white">Vibration</p>
                        <button 
                          onClick={() => setMedAlarmSettings(prev => ({ ...prev, alarmVibration: !prev.alarmVibration }))}
                          className={`w-14 h-8 rounded-full transition-all relative ${medAlarmSettings.alarmVibration ? 'bg-green-500' : 'bg-gray-200'}`}
                        >
                          <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all ${medAlarmSettings.alarmVibration ? 'left-7' : 'left-1'}`}></div>
                        </button>
                      </div>
                      <div className="flex items-center justify-between p-4">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Alarm Duration</p>
                        <select className="bg-transparent font-bold text-sm outline-none cursor-pointer">
                          <option>1 minute</option>
                          <option>2 minutes</option>
                          <option>5 minutes</option>
                        </select>
                      </div>
                    </div>
                  </section>

                  <section className="space-y-6">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">General</h4>
                    <div className="space-y-4">
                       <div className="flex items-center justify-between p-2">
                         <p className="text-sm font-black dark:text-white">Snooze Time</p>
                         <span className="text-sm text-gray-400 font-bold">{medAlarmSettings.snoozeTime}</span>
                       </div>
                       <div className="flex items-center justify-between p-2">
                         <p className="text-sm font-black dark:text-white">Repeats</p>
                         <span className="text-sm text-gray-400 font-bold">{medAlarmSettings.repeats}</span>
                       </div>
                    </div>
                  </section>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "health_analyst" && (
            <motion.div
              key="analyst-tab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 pb-32"
            >
              <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Health Analytics</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-900 p-8 rounded-[40px] shadow-sm border border-gray-100 dark:border-white/5">
                   <h3 className="text-sm font-black dark:text-gray-200 mb-6 flex items-center gap-2">
                     <Activity size={18} className="text-red-500" /> Vital Statistics
                   </h3>
                   <div className="h-48 flex items-end justify-between gap-2 px-2">
                     {[40, 65, 45, 80, 55, 90, 70].map((h, i) => (
                       <motion.div
                         key={i}
                         initial={{ height: 0 }}
                         animate={{ height: `${h}%` }}
                         className={`w-full rounded-t-xl ${i === 5 ? 'bg-blue-600' : 'bg-blue-200 dark:bg-blue-900/40'}`}
                       ></motion.div>
                     ))}
                   </div>
                   <div className="flex justify-between mt-4 px-2 text-[10px] font-bold text-gray-400">
                     <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                   </div>
                </div>

                <div className="bg-white dark:bg-gray-900 p-8 rounded-[40px] shadow-sm border border-gray-100 dark:border-white/5">
                   <h3 className="text-sm font-black dark:text-gray-200 mb-6">Health Parameters</h3>
                   <div className="space-y-6">
                     {[
                       { label: 'Sugar Level', val: '95', unit: 'mg/dL', status: 'Optimal', color: 'text-green-500' },
                       { label: 'Blood Pressure', val: '120/80', unit: 'mmHg', status: 'Normal', color: 'text-blue-500' },
                       { label: 'Heart Rate', val: '72', unit: 'bpm', status: 'Stable', color: 'text-red-500' }
                     ].map((p, i) => (
                       <div key={i} className="flex items-center justify-between">
                         <div>
                           <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{p.label}</p>
                           <p className="text-xl font-black dark:text-white">{p.val} <span className="text-[10px] font-bold text-gray-400">{p.unit}</span></p>
                         </div>
                         <div className={`text-[10px] font-black uppercase px-3 py-1 bg-gray-50 dark:bg-gray-800 rounded-full ${p.color}`}>
                           {p.status}
                         </div>
                       </div>
                     ))}
                   </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "habits" && (
            <motion.div
              key="habits-tab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 pb-32"
            >
              <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Habit Tracker</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { title: 'Drink Water', goal: '3 Liters', icon: Droplets, color: 'text-blue-500', bg: 'bg-blue-50' },
                  { title: 'Morning Walk', goal: '5000 Steps', icon: Footprints, color: 'text-orange-500', bg: 'bg-orange-50' },
                  { title: 'Meditation', goal: '15 Minutes', icon: Wind, color: 'text-teal-500', bg: 'bg-teal-50' },
                  { title: 'Deep Sleep', goal: '8 Hours', icon: Moon, color: 'text-indigo-500', bg: 'bg-indigo-50' }
                ].map((h, i) => (
                  <div key={i} className="bg-white dark:bg-gray-900 p-6 rounded-[32px] border border-gray-100 dark:border-white/5 shadow-sm flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-14 h-14 ${h.bg} dark:bg-white/5 rounded-2xl flex items-center justify-center ${h.color}`}>
                        <h.icon size={28} />
                      </div>
                      <div>
                        <h4 className="text-base font-black dark:text-white">{h.title}</h4>
                        <p className="text-xs font-bold text-gray-400">Daily: {h.goal}</p>
                      </div>
                    </div>
                    <button className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg transform active:scale-90 transition-all">
                      <Check size={24} />
                    </button>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {activeTab === "reports" && (
            <motion.div
              key="reports-tab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 pb-32 transition-colors duration-300"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Reports</h2>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Medical records & test results</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative flex-1 sm:w-48 group">
                    <Calendar size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
                    <input 
                      type="date" 
                      value={reportSearchDate}
                      onChange={(e) => setReportSearchDate(e.target.value)}
                      className="w-full pl-11 pr-10 py-3.5 bg-white dark:bg-gray-800 border-none rounded-2xl font-bold text-xs text-gray-900 dark:text-white shadow-xs focus:ring-2 ring-blue-500/20 outline-none"
                    />
                    {reportSearchDate && (
                      <button 
                        onClick={() => setReportSearchDate("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 p-1"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button 
                    onClick={() => setShowAddReportModal(true)} 
                    className="shrink-0 bg-blue-600 text-white p-4 rounded-2xl shadow-xl shadow-blue-200 hover:scale-105 active:scale-95 transition-all"
                  >
                    <Plus size={24} />
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 p-8 rounded-[40px] border border-gray-100 dark:border-white/5 shadow-sm">
                <div className="space-y-4">
                  {medicalReports
                    .filter(rep => !reportSearchDate || rep.date === reportSearchDate)
                    .length > 0 ? medicalReports
                    .filter(rep => !reportSearchDate || rep.date === reportSearchDate)
                    .map((rep) => (
                    <div key={rep.id} className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all rounded-2xl group border border-transparent hover:border-gray-100 dark:hover:border-white/10">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 ${rep.type === 'prescription' ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-600' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-600'} rounded-xl flex items-center justify-center text-[10px] font-black uppercase`}>
                          {rep.type === 'prescription' ? 'Rx' : 'PDF'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-black text-gray-900 dark:text-white truncate">{rep.title}</h4>
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{rep.date} • {rep.clinicName || 'Personal Scan'}</p>
                        </div>
                      </div>
                        <div className="flex items-center gap-3">
                          <button 
                            onClick={() => handleViewReport(rep)}
                            className="bg-blue-600 text-white px-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-200 dark:shadow-none hover:scale-105 transition-all flex items-center gap-2"
                          >
                            <Eye size={14} /> View Report
                          </button>
                          <button 
                            onClick={() => handleDeleteReport(rep.id)}
                            className="p-2.5 text-gray-300 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                    </div>
                  )) : (
                    <div className="py-20 text-center">
                      <FileText size={48} className="mx-auto text-gray-200 dark:text-gray-800 mb-4" />
                      <p className="text-sm font-bold text-gray-400 italic">No medical records found.</p>
                      <button 
                        onClick={() => setShowAddReportModal(true)}
                        className="mt-4 text-blue-600 font-black text-[10px] uppercase tracking-widest underline decoration-2 underline-offset-4"
                      >
                        Upload your first record
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "history" && (
            <motion.div
              key="history-tab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 pb-32 transition-colors duration-300"
            >
              <h2 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Records History</h2>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { id: 'appointments', label: 'Appointments', icon: Calendar, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20' },
                  { id: 'medicine', label: 'Medicine', icon: Pill, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-900/20' },
                  { id: 'analyst', label: 'Analyst', icon: Activity, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-900/20' },
                  { id: 'habits', label: 'Habits', icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50 dark:bg-green-900/20' }
                ].map((h) => (
                  <button 
                    key={h.id} 
                    onClick={() => setHistorySubTab(h.id as any)}
                    className={`bg-white dark:bg-gray-900 p-6 rounded-[32px] border transition-all flex flex-col items-center gap-4 group hover:scale-105 shadow-sm ${
                      historySubTab === h.id ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-gray-100 dark:border-white/5'
                    }`}
                  >
                    <div className={`w-14 h-14 ${h.bg} rounded-2xl flex items-center justify-center ${h.color}`}>
                      <h.icon size={28} />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">{h.label}</span>
                  </button>
                ))}
              </div>

              <div className="bg-white dark:bg-gray-900 p-8 rounded-[40px] border border-gray-100 dark:border-white/5 shadow-sm">
                 <div className="flex items-center justify-between mb-8">
                   <h3 className="text-lg font-black dark:text-white capitalize">{historySubTab} History</h3>
                   <div className="flex gap-2">
                     <button className="px-4 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase">All</button>
                     <button className="px-4 py-2 bg-gray-50 dark:bg-gray-800 text-gray-400 rounded-xl text-[10px] font-black uppercase">Filter</button>
                   </div>
                 </div>
                 
                 <div className="space-y-4">
                    {historySubTab === 'medicine' ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="border-b border-gray-50 dark:border-white/5">
                              <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-wider">Medicine</th>
                              <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-wider">Time</th>
                              <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-wider text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50 dark:divide-white/5">
                            {medicineHistory.length > 0 ? medicineHistory.map(log => (
                              <tr key={log.id}>
                                <td className="py-4">
                                  <p className="text-sm font-black dark:text-white">{log.medicineName || log.name}</p>
                                  <p className="text-[10px] font-bold text-gray-400">{log.date}</p>
                                </td>
                                <td className="py-4 text-xs font-bold dark:text-gray-300">{log.timing}</td>
                                <td className="py-4 text-right">
                                  <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-full ${log.status === 'taken' ? 'bg-green-100 dark:bg-green-900/30 text-green-600' : 'bg-red-100 dark:bg-red-900/30 text-red-600'}`}>
                                    {log.status}
                                  </span>
                                </td>
                              </tr>
                            )) : (
                              <tr><td colSpan={3} className="py-8 text-center text-sm text-gray-400 italic">No medicine history</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    ) : historySubTab === 'appointments' ? (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left">
                          <thead>
                            <tr className="border-b border-gray-50 dark:border-white/5">
                              <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-wider">Clinic</th>
                              <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-wider">Date & Time</th>
                              <th className="pb-4 text-[10px] font-black text-gray-400 uppercase tracking-wider text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50 dark:divide-white/5">
                            {appointments.length > 0 ? [...appointments].sort((a,b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()).map(apt => (
                              <tr key={apt.id}>
                                <td className="py-4">
                                  <p className="text-sm font-black dark:text-white">{apt.clinicName}</p>
                                  <p className="text-[10px] font-bold text-gray-400 uppercase">ID: {apt.id.slice(-6)}</p>
                                </td>
                                <td className="py-4">
                                  <p className="text-xs font-bold dark:text-gray-300">{apt.appointmentDate}</p>
                                  <p className="text-[10px] text-gray-400">{apt.appointmentTime || "Time TBD"}</p>
                                </td>
                                <td className="py-4 text-right">
                                  <span className={`text-[8px] font-black uppercase px-2 py-1 rounded-full ${
                                    apt.status === 'confirmed' ? 'bg-green-100 text-green-600' :
                                    apt.status === 'cancelled' ? 'bg-red-100 text-red-600' :
                                    'bg-yellow-100 text-yellow-600'
                                  }`}>
                                    {apt.status}
                                  </span>
                                </td>
                              </tr>
                            )) : (
                              <tr><td colSpan={3} className="py-8 text-center text-sm text-gray-400 italic">No appointment records</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="py-20 text-center">
                        <HistoryIcon size={48} className="mx-auto text-gray-200 dark:text-gray-800 mb-4" />
                        <p className="text-sm font-bold text-gray-400 italic">No {historySubTab} records found.</p>
                      </div>
                    )}
                 </div>
              </div>
            </motion.div>
          )}

          {activeTab === "profile" && (
            <motion.div
              key="profile-tab"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 pb-32 transition-colors duration-300"
            >
              <div className="bg-white dark:bg-gray-900 p-8 rounded-[40px] shadow-sm border border-gray-100 dark:border-white/5 text-center">
                <div className="relative w-32 h-32 mx-auto mb-6">
                  <img 
                    src={`https://images.unsplash.com/photo-1594824476967-48c8b964273f?q=80&w=300&auto=format&fit=crop`} 
                    alt="Profile" 
                    className="w-full h-full rounded-full border-4 border-blue-50 dark:border-blue-900 shadow-xl object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full shadow-lg border-2 border-white dark:border-gray-900">
                    <Edit2 size={16} />
                  </div>
                </div>
                <h2 className="text-2xl font-black text-gray-900 dark:text-white">{user.name}</h2>
                <p className="text-gray-400 font-bold text-sm uppercase tracking-widest mt-1">{user.email}</p>
                
                <div className="grid grid-cols-2 gap-4 mt-8">
                  <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-3xl border border-blue-100 dark:border-blue-800/30">
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-wider mb-1">Total Appointments</p>
                    <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{appointments.length}</p>
                  </div>
                  <div className="bg-purple-50 dark:bg-purple-900/30 p-4 rounded-3xl border border-purple-100 dark:border-purple-800/30">
                    <p className="text-[10px] font-black text-purple-400 uppercase tracking-wider mb-1">Medicines</p>
                    <p className="text-2xl font-black text-purple-600 dark:text-purple-400">{reminders.length}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={() => setShowEditProfileModal(true)}
                  className="w-full bg-white dark:bg-gray-900 p-5 rounded-3xl shadow-xs border border-gray-100 dark:border-white/5 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gray-50 dark:bg-gray-800 rounded-xl flex items-center justify-center text-gray-400">
                      <UserIcon size={20} />
                    </div>
                    <span className="font-bold text-gray-700 dark:text-gray-300">Personal Information</span>
                  </div>
                  <ChevronRight size={18} className="text-gray-300" />
                </button>
                {[
                  { label: "My Medical Records", icon: Shield, action: () => setActiveTab("reports") },
                  { label: "Family Members", icon: Users, action: () => setActiveTab("family") },
                  { label: "Settings", icon: Activity, action: () => {} }
                ].map((item, idx) => (
                  <button 
                    key={idx} 
                    onClick={item.action}
                    className="w-full bg-white dark:bg-gray-900 p-5 rounded-3xl shadow-xs border border-gray-100 dark:border-white/5 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-gray-800 transition-all"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-gray-50 dark:bg-gray-800 rounded-xl flex items-center justify-center text-gray-400">
                        <item.icon size={20} />
                      </div>
                      <span className="font-bold text-gray-700 dark:text-gray-300">{item.label}</span>
                    </div>
                    <ChevronRight size={18} className="text-gray-300" />
                  </button>
                ))}
                <button 
                  onClick={onLogout}
                  className="w-full bg-red-50 p-5 rounded-3xl shadow-xs border border-red-100 flex items-center gap-4 text-red-600 hover:bg-red-100 transition-all mt-6"
                >
                  <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                    <LogOut size={20} />
                  </div>
                  <span className="font-black">Logout</span>
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === "appointments" && (
            <motion.div
              key="appointments-tab"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4">
                <button onClick={() => setActiveTab("dashboard")} className="p-2 bg-white rounded-xl shadow-sm border border-gray-100 text-gray-400">
                  <ChevronDown className="rotate-90" size={20} />
                </button>
                <h3 className="text-xl font-black text-gray-900">My Appointments</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {appointments.length === 0 ? (
                  <div className="md:col-span-2 bg-white p-12 rounded-[32px] text-center border border-gray-100 shadow-sm">
                    <Calendar size={48} className="mx-auto text-gray-200 mb-4" />
                    <p className="text-gray-400 font-bold">No appointments found</p>
                  </div>
                ) : (
                  appointments.map((apt) => (
                    <div key={apt.id} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="font-extrabold text-gray-900">{apt.clinicName}</h4>
                          <p className="text-gray-400 text-[10px] font-bold uppercase tracking-wider">Appointment ID: {apt.id.slice(-6)}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-extrabold uppercase ${
                          apt.status === 'confirmed' ? 'bg-green-100 text-green-600' :
                          apt.status === 'cancelled' ? 'bg-red-100 text-red-600' :
                          'bg-yellow-100 text-yellow-600'
                        }`}>
                          {apt.status}
                        </span>
                      </div>
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-sm font-bold text-gray-600">
                          <Calendar size={16} className="text-[#005f73]" /> {formatISTDate(apt.appointmentTime || apt.createdAt)}
                        </div>
                        <div className="flex items-center gap-2 text-sm font-bold text-gray-600">
                          <Clock size={16} className="text-[#0a9396]" /> {apt.appointmentTime ? formatISTTime(apt.appointmentTime) : "TBD"}
                        </div>
                      </div>
                      {apt.status === 'pending' && (
                        <button className="w-full bg-red-50 text-red-600 font-bold py-2 rounded-xl text-xs hover:bg-red-100 transition-all">
                          Cancel Appointment
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          )}

        </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-blue-50 px-6 py-3 flex justify-between items-center z-50 shadow-[0_-8px_30px_rgba(0,0,0,0.04)]">
        {[
          { id: "dashboard", icon: LayoutDashboard, label: "Home" },
          { id: "search", icon: Search, label: "Search" },
          { id: "medicine", icon: Pill, label: "Meds" },
          { id: "history", icon: HistoryIcon, label: "History" },
          { id: "profile", icon: UserIcon, label: "Profile" },
          { id: "logout", icon: LogOut, label: "Exit", action: onLogout }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => tab.action ? tab.action() : setActiveTab(tab.id)}
            className={`flex flex-col items-center gap-1 transition-all ${
              activeTab === tab.id ? "text-blue-600" : "text-gray-400"
            }`}
          >
            <div className={`p-2 rounded-xl transition-all ${
              activeTab === tab.id ? "bg-blue-50" : ""
            }`}>
              <tab.icon size={20} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest">{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Modals */}
      <AnimatePresence>
        {showClinicSearchModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              className="bg-white dark:bg-gray-950 w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden border border-white/10"
            >
              <div className="p-8 bg-linear-to-br from-blue-600 to-blue-700 text-white relative">
                <button 
                  onClick={() => setShowClinicSearchModal(false)}
                  className="absolute top-6 right-6 p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-all"
                >
                  <X size={24} />
                </button>
                <div className="mb-6">
                  <h3 className="text-3xl font-black">Search Clinics</h3>
                  <p className="text-blue-100/70 text-sm font-bold mt-1 uppercase tracking-widest">Find expert care near you</p>
                </div>

                <div className="space-y-4">
                  <div className="relative group">
                    <Stethoscope size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-200 group-focus-within:text-white transition-colors" />
                    <select 
                      value={searchDepartment}
                      onChange={(e) => setSearchDepartment(e.target.value)}
                      className="w-full pl-14 pr-6 py-4 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl font-bold text-white outline-hidden cursor-pointer focus:bg-white/20 transition-all"
                    >
                      <option value="" className="text-gray-900">All Departments</option>
                      <option value="Dental" className="text-gray-900">Dental Care</option>
                      <option value="Dermatology" className="text-gray-900">Dermatology</option>
                      <option value="Cardiology" className="text-gray-900">Cardiology</option>
                      <option value="Gynecology" className="text-gray-900">Gynecology</option>
                      <option value="Pediatrics" className="text-gray-900">Pediatrics</option>
                      <option value="Orthopedics" className="text-gray-900">Orthopedics</option>
                    </select>
                  </div>

                  <div className="relative group">
                    <MapPin size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-200 group-focus-within:text-white transition-colors" />
                    <input 
                      type="text" 
                      placeholder="Search Location (City or Area)..." 
                      value={searchLocation}
                      onChange={(e) => setSearchLocation(e.target.value)}
                      className="w-full pl-14 pr-6 py-4 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl font-bold text-white outline-hidden placeholder:text-blue-200/50 focus:bg-white/20 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="p-8">
                <button 
                  onClick={() => {
                    setActiveTab('search');
                    setSearchCategory('clinics');
                    setShowClinicSearchModal(false);
                  }}
                  className="w-full py-5 bg-blue-600 text-white rounded-[28px] text-lg font-black shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                >
                  <Search size={22} /> Search Best Clinics
                </button>
                <p className="text-center text-xs font-bold text-gray-400 mt-4 uppercase tracking-widest">
                  Showing results for {searchDepartment || 'All Departments'} in {searchLocation}
                </p>
              </div>
            </motion.div>
          </div>
        )}

        {showAddReportModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[120] flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white dark:bg-gray-900 w-full max-w-xl rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 bg-linear-to-br from-blue-600 to-blue-800 text-white shrink-0 relative">
                <button 
                  onClick={() => setShowAddReportModal(false)}
                  className="absolute top-6 right-6 p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-all"
                >
                  <X size={24} />
                </button>
                <div className="flex items-center gap-4 mb-4">
                   <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md border border-white/30">
                      <FileSearch size={32} />
                   </div>
                   <div>
                     <h3 className="text-2xl font-black">Add Medical Report</h3>
                     <p className="text-blue-100/60 text-[10px] font-bold uppercase tracking-widest">Secure Document Upload</p>
                   </div>
                </div>
              </div>

              <div className="p-8 overflow-y-auto no-scrollbar space-y-6 flex-1">
                <form id="reportForm" onSubmit={handleAddReport} className="space-y-6">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        type="button"
                        onClick={() => setReportForm({ ...reportForm, type: 'report' })}
                        className={`py-4 rounded-[24px] border-2 font-black text-xs uppercase tracking-widest transition-all ${
                          reportForm.type === 'report' ? 'bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-100' : 'bg-gray-50 border-transparent text-gray-400'
                        }`}
                      >
                        Lab Report
                      </button>
                      <button 
                        type="button"
                        onClick={() => setReportForm({ ...reportForm, type: 'prescription' })}
                        className={`py-4 rounded-[24px] border-2 font-black text-xs uppercase tracking-widest transition-all ${
                          reportForm.type === 'prescription' ? 'bg-orange-500 border-orange-500 text-white shadow-xl shadow-orange-100' : 'bg-gray-50 border-transparent text-gray-400'
                        }`}
                      >
                        Prescription
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4">Report Title</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Blood Test Result"
                        value={reportForm.title}
                        onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                        className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800/50 rounded-[24px] border-none font-bold text-gray-900 dark:text-white outline-none focus:ring-2 ring-blue-500/20"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4">Hospital/Clinic Name</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Apollo Diagnostics"
                        value={reportForm.clinicName}
                        onChange={(e) => setReportForm({ ...reportForm, clinicName: e.target.value })}
                        className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800/50 rounded-[24px] border-none font-bold text-gray-900 dark:text-white outline-none focus:ring-2 ring-blue-500/20"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       <div className="space-y-1">
                         <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4">Date</label>
                         <input 
                           type="date" 
                           value={reportForm.date}
                           onChange={(e) => setReportForm({ ...reportForm, date: e.target.value })}
                           className="w-full px-6 py-4 bg-gray-50 dark:bg-gray-800/50 rounded-[24px] border-none font-bold text-gray-900 dark:text-white outline-none"
                           required
                         />
                       </div>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-4">Upload Document</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                       {/* Input File (Generic) */}
                       <input 
                         type="file" 
                         id="fileInput" 
                         className="hidden" 
                         accept="image/*,application/pdf"
                         onChange={(e) => {
                           const file = e.target.files?.[0];
                           if (file) setReportForm({ ...reportForm, fileUrl: 'mock-file-url' });
                         }}
                       />
                       {/* Input File (Camera) */}
                       <input 
                         type="file" 
                         id="cameraInput" 
                         className="hidden" 
                         accept="image/*"
                         capture="environment"
                         onChange={(e) => {
                           const file = e.target.files?.[0];
                           if (file) setReportForm({ ...reportForm, fileUrl: 'mock-captured-image-url' });
                         }}
                       />

                       <button 
                         type="button"
                         onClick={() => document.getElementById('fileInput')?.click()}
                         className={`flex flex-col items-center gap-3 p-6 rounded-[32px] border-2 border-dashed transition-all ${
                            reportForm.fileUrl ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-600' : 'border-gray-200 dark:border-white/5 text-gray-500'
                         }`}
                       >
                         <Upload size={32} />
                         <span className="text-[10px] font-black uppercase tracking-widest">File Manager</span>
                       </button>

                       <button 
                         type="button"
                         onClick={() => document.getElementById('cameraInput')?.click()}
                         className="flex flex-col items-center gap-3 p-6 rounded-[32px] border-2 border-dashed border-gray-200 dark:border-white/5 text-gray-500 hover:border-blue-500 hover:bg-blue-50 transition-all transition-all"
                       >
                         <Camera size={32} />
                         <span className="text-[10px] font-black uppercase tracking-widest">Use Camera</span>
                       </button>
                    </div>
                    {reportForm.fileUrl && (
                      <div className="bg-green-50 dark:bg-green-900/10 p-4 rounded-2xl flex items-center justify-between border border-green-100">
                         <div className="flex items-center gap-3">
                           <CheckCircle2 size={20} className="text-green-500" />
                           <span className="text-xs font-black text-green-600">Document Selected</span>
                         </div>
                         <button onClick={() => setReportForm({ ...reportForm, fileUrl: '' })} className="text-[10px] font-black text-red-500 uppercase">Remove</button>
                      </div>
                    )}
                  </div>
                </form>
              </div>

              <div className="p-8 border-t border-gray-100 dark:border-white/5 shrink-0">
                <button 
                  form="reportForm"
                  type="submit"
                  disabled={!reportForm.fileUrl || !reportForm.title}
                  className={`w-full py-5 rounded-[28px] text-lg font-black shadow-2xl transition-all flex items-center justify-center gap-3 ${
                    (!reportForm.fileUrl || !reportForm.title) ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-600 text-white shadow-blue-200 hover:scale-[1.02] active:scale-[0.98]'
                  }`}
                >
                  <Upload size={24} /> Save Report
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {activeCatalogue && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Catalogue Header */}
              <div className={`p-8 relative overflow-hidden shrink-0 ${
                activeCatalogue === 'hypertension' ? 'bg-blue-600' : 
                activeCatalogue === 'diabetes' ? 'bg-orange-500' : 'bg-indigo-600'
              } text-white`}>
                <button 
                  onClick={() => setActiveCatalogue(null)}
                  className="absolute top-6 right-6 w-10 h-10 bg-white/20 hover:bg-white/30 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/20 transition-all active:scale-90 z-10"
                >
                  <X size={20} />
                </button>
                <div className="relative z-0 opacity-10 absolute -right-10 -bottom-10">
                  {activeCatalogue === 'hypertension' ? <Heart size={200} /> : activeCatalogue === 'diabetes' ? <Droplets size={200} /> : <Brain size={200} />}
                </div>
                <div className="relative z-10">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4 border border-white/30 backdrop-blur-md">
                    {activeCatalogue === 'hypertension' ? <Heart size={24} /> : activeCatalogue === 'diabetes' ? <Droplets size={24} /> : <Brain size={24} />}
                  </div>
                  <h3 className="text-3xl font-black">{activeCatalogue === 'hypertension' ? 'Hypertension Care' : activeCatalogue === 'diabetes' ? 'Diabetic Life' : 'Stress Management'}</h3>
                  <p className="text-white/70 text-xs font-bold uppercase tracking-widest mt-2">Comprehensive Patient Guide</p>
                </div>
              </div>

              {/* Catalogue Content */}
              <div className="p-8 overflow-y-auto no-scrollbar space-y-8 flex-1">
                {activeCatalogue === 'hypertension' && (
                  <>
                    <section className="space-y-4">
                      <h4 className="text-xl font-black flex items-center gap-2"><Activity size={20} className="text-red-500" /> Understanding BP</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-5 bg-red-50 dark:bg-red-900/10 rounded-3xl border border-red-100 dark:border-red-900/20">
                          <p className="text-xs font-black text-red-600 uppercase mb-2">High BP (Hypertension)</p>
                          <p className="text-[11px] font-medium leading-relaxed opacity-80">Pressure over 140/90. Can damage arteries and lead to heart stroke. Often "silent".</p>
                        </div>
                        <div className="p-5 bg-blue-50 dark:bg-blue-900/10 rounded-3xl border border-blue-100 dark:border-blue-900/20">
                          <p className="text-xs font-black text-blue-600 uppercase mb-2">Low BP (Hypotension)</p>
                          <p className="text-[11px] font-medium leading-relaxed opacity-80">Pressure below 90/60. Can cause dizziness, fainting, or shock.</p>
                        </div>
                      </div>
                    </section>
                    <section className="space-y-4">
                      <h4 className="text-xl font-black flex items-center gap-2"><Zap size={20} className="text-orange-500" /> BP-Free Routine</h4>
                      <div className="space-y-3">
                        {[
                          { title: 'DASH Diet', desc: 'Focus on fruits, veggies, and lean protein. Low sodium (<2.3g/day).' },
                          { title: 'Morning Movement', desc: '30 mins of brisk walking or swimming daily.' },
                          { title: 'Salt Control', desc: 'Reduce salt intake. Use herbs and spices for flavor instead.' },
                          { title: 'Regular Vitals', desc: 'Log your BP twice daily in the Health Analyst tab.' }
                        ].map((item, i) => (
                          <div key={i} className="flex gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50">
                            <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center shrink-0 text-blue-600 font-black text-xs">{i+1}</div>
                            <div>
                                <p className="font-extrabold text-sm">{item.title}</p>
                                <p className="text-xs opacity-60 leading-relaxed font-medium mt-1">{item.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                )}

                {activeCatalogue === 'diabetes' && (
                  <>
                    <section className="space-y-4">
                      <h4 className="text-xl font-black flex items-center gap-2"><FlaskConical size={20} className="text-orange-500" /> Sugar Balance</h4>
                      <div className="space-y-4">
                        <div className="p-6 bg-orange-50 dark:bg-orange-900/10 rounded-[32px] border border-orange-100">
                          <p className="text-xs font-black text-orange-600 uppercase mb-3">Hypoglycemia (Low Sugar) Warning</p>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Signs</p>
                              <ul className="text-[11px] font-bold space-y-1">
                                <li>• Shaking/Sweating</li>
                                <li>• Confusion</li>
                                <li>• Fast Heartbeat</li>
                              </ul>
                            </div>
                            <div>
                              <p className="text-[10px] font-black uppercase text-gray-400 mb-1">Home Treatment</p>
                              <p className="text-[11px] font-medium leading-tight">15-15 Rule: Eat 15g Fast Carbs (e.g. 1 tbsp honey), wait 15m, re-check.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>
                    <section className="space-y-4">
                      <h4 className="text-xl font-black flex items-center gap-2"><Utensils size={20} className="text-green-500" /> Diabetic Diet Chart</h4>
                      <div className="grid grid-cols-2 gap-3">
                        {['Leafy Greens', 'Whole Grains', 'Fatty Fish', 'Greek Yogurt', 'Berries', 'Nuts & Seeds'].map(food => (
                          <div key={food} className="px-5 py-4 rounded-2xl bg-green-50 dark:bg-green-900/10 border border-green-100 flex items-center gap-2">
                            <CheckCircle2 size={16} className="text-green-500 shrink-0" />
                            <span className="text-xs font-black">{food}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                )}

                {activeCatalogue === 'stress' && (
                  <>
                    <section className="space-y-4">
                      <h4 className="text-xl font-black flex items-center gap-2"><Smile size={20} className="text-indigo-500" /> Mind Mastery</h4>
                      <div className="p-6 bg-indigo-50 dark:bg-indigo-900/10 rounded-[32px] border border-indigo-100">
                        <p className="text-xs font-black text-indigo-600 uppercase mb-3">Simple Explanation</p>
                        <p className="text-[12px] font-medium leading-relaxed opacity-80">
                          Stress is your body's reaction to change. While normal, chronic stress releases "Cortisol" which can harm your immune system. Management is about training your brain to reset.
                        </p>
                      </div>
                    </section>
                    <section className="space-y-4">
                      <h4 className="text-xl font-black">How to decrease Stress</h4>
                      <div className="grid grid-cols-1 gap-4">
                        {[
                          { title: 'Box Breathing', des: 'Inhale 4s, Hold 4s, Exhale 4s, Hold 4s. Repeat 5 times.', icon: Wind, color: 'text-blue-500' },
                          { title: 'Digital Detox', des: 'No screens 1 hour before sleep and first thing in morning.', icon: Smartphone, color: 'text-purple-500' },
                          { title: 'Gratitude Journal', des: 'List 3 things you are thankful for every evening.', icon: ClipboardList, color: 'text-orange-500' }
                        ].map((item, i) => (
                          <div key={i} className="p-5 bg-white dark:bg-gray-800 rounded-3xl border border-gray-100 dark:border-white/5 flex gap-4">
                            <div className={`w-12 h-12 rounded-2xl bg-gray-50 dark:bg-gray-900 flex items-center justify-center ${item.color}`}>
                              <item.icon size={24} />
                            </div>
                            <div>
                              <p className="font-extrabold text-sm">{item.title}</p>
                              <p className="text-[11px] font-medium opacity-60 mt-1 leading-relaxed">{item.des}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </>
                )}
              </div>
              
              <div className="p-8 border-t border-gray-50 dark:border-white/5 shrink-0">
                <button 
                  onClick={() => setActiveCatalogue(null)}
                  className="w-full py-5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-[28px] text-sm font-black active:scale-95 transition-all shadow-xl"
                >
                  Got it, thanks!
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showEmergencyModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-[40px] shadow-2xl overflow-hidden border-4 border-red-50"
            >
              <div className="bg-linear-to-br from-red-600 to-red-700 p-8 text-white text-center relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
                <div className="w-20 h-20 bg-white/20 rounded-full mx-auto flex items-center justify-center mb-4 backdrop-blur-md border border-white/30">
                  <AlertCircle size={40} />
                </div>
                <h3 className="text-2xl font-black">Emergency System</h3>
                <p className="text-white/80 text-[10px] font-bold uppercase tracking-widest mt-1">Immediate Assistance Required?</p>
              </div>
              
              <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto no-scrollbar">
                <div className="flex flex-col items-center gap-4">
                  <motion.button
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="w-24 h-24 bg-red-600 rounded-full shadow-2xl shadow-red-200 flex items-center justify-center text-white border-4 border-white"
                  >
                    <AlertCircle size={40} />
                  </motion.button>
                  <p className="text-sm font-black text-red-600 uppercase tracking-widest">SOS ACTIVE</p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: "Doctor", icon: PhoneCall, color: "bg-blue-50 text-blue-600 border-blue-100" },
                    { label: "Ambulance", icon: Hospital, color: "bg-red-50 text-red-600 border-red-100" },
                    { label: "Family", icon: Users, color: "bg-green-50 text-green-600 border-green-100" }
                  ].map((btn, idx) => (
                    <button key={idx} className={`${btn.color} p-4 rounded-2xl border flex flex-col items-center gap-2 group hover:scale-105 transition-all shadow-sm`}>
                      <btn.icon size={20} />
                      <span className="text-[10px] font-black uppercase tracking-tighter">{btn.label}</span>
                    </button>
                  ))}
                </div>

                <div className="bg-gray-50 p-4 rounded-3xl border border-gray-100">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-black text-gray-900 uppercase tracking-wider">Nearby Hospital</h4>
                    <span className="text-[10px] font-bold text-blue-600">1.2 km away</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-white rounded-xl overflow-hidden border border-gray-200">
                      <img src="https://picsum.photos/seed/hospital/100/100" className="w-full h-full object-cover" alt="Map" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-gray-900 leading-none mb-1">City General Hospital</p>
                      <p className="text-[10px] font-bold text-gray-400">Shivaji Nagar, Pune</p>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Personal Emergency Contacts</h4>
                    <button 
                      onClick={() => setShowAddEmergencyModal(true)}
                      className="text-[10px] font-black text-red-600 uppercase tracking-widest flex items-center gap-1"
                    >
                      <Plus size={12} /> Add New
                    </button>
                  </div>
                  <div className="space-y-3">
                    {emergencyContacts.map((contact) => (
                      <div key={contact.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 group">
                        <a href={`tel:${contact.phone}`} className="flex items-center gap-3 flex-1">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${contact.type === 'doctor' ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'}`}>
                            {contact.type === 'doctor' ? <Stethoscope size={20} /> : <Users size={20} />}
                          </div>
                          <div>
                            <p className="text-sm font-black text-gray-900">{contact.name}</p>
                            <p className="text-[10px] font-bold text-gray-400">{contact.phone} • {contact.type}</p>
                          </div>
                        </a>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => handleDeleteEmergencyContact(contact.id)}
                            className="p-2 text-gray-300 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </button>
                          <a href={`tel:${contact.phone}`} className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-red-500 shadow-xs">
                            <Phone size={14} />
                          </a>
                        </div>
                      </div>
                    ))}
                    {emergencyContacts.length === 0 && (
                      <p className="text-center text-[10px] font-bold text-gray-300 uppercase py-4">No personal contacts added</p>
                    )}
                  </div>
                </div>

                <button 
                  onClick={() => setShowEmergencyModal(false)}
                  className="w-full bg-gray-100 text-gray-500 font-black py-4 rounded-2xl hover:bg-gray-200 transition-all"
                >
                  CANCEL
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {showBookingModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-900 w-full max-w-md rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-white/10"
            >
              <div className="bg-linear-to-r from-[#005f73] to-[#0a9396] p-8 text-white shrink-0 relative">
                <button 
                  onClick={() => setShowBookingModal(false)}
                  className="absolute top-6 right-6 p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-all"
                >
                  <X size={20} />
                </button>
                <div className="mb-1">
                  <h3 className="text-3xl font-black">Book Appointment</h3>
                  <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mt-1">at {selectedClinic?.name}</p>
                </div>
              </div>
              <form onSubmit={handleBookAppointment} className="p-8 space-y-6 overflow-y-auto no-scrollbar flex-1">
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5 ml-4">Patient Name</label>
                  <input 
                    type="text" 
                    value={bookingForm.patientName}
                    onChange={(e) => setBookingForm({ ...bookingForm, patientName: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-[24px] px-6 py-4 text-sm font-bold outline-none dark:text-white focus:ring-2 ring-blue-500/20"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5 ml-4">Age</label>
                    <input 
                      type="number" 
                      value={bookingForm.patientAge}
                      onChange={(e) => setBookingForm({ ...bookingForm, patientAge: e.target.value })}
                      className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-[24px] px-6 py-4 text-sm font-bold outline-none dark:text-white focus:ring-2 ring-blue-500/20"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5 ml-4">Gender</label>
                    <select 
                      value={bookingForm.patientGender}
                      onChange={(e) => setBookingForm({ ...bookingForm, patientGender: e.target.value })}
                      className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-[24px] px-6 py-4 text-sm font-bold outline-none dark:text-white"
                      required
                    >
                      <option value="M">Male</option>
                      <option value="F">Female</option>
                      <option value="O">Other</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5 ml-4">Date</label>
                    <input 
                      type="date" 
                      min={getISTDateString()}
                      value={bookingForm.preferredDate}
                      onChange={(e) => setBookingForm({ ...bookingForm, preferredDate: e.target.value })}
                      className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-[24px] px-6 py-4 text-sm font-bold outline-none dark:text-white focus:ring-2 ring-blue-500/20"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5 ml-4">Time</label>
                    <input 
                      type="time" 
                      value={bookingForm.preferredTime}
                      onChange={(e) => setBookingForm({ ...bookingForm, preferredTime: e.target.value })}
                      className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-[24px] px-6 py-4 text-sm font-bold outline-none dark:text-white focus:ring-2 ring-blue-500/20"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5 ml-4">WhatsApp Contact</label>
                  <input 
                    type="tel" 
                    value={bookingForm.patientPhone}
                    onChange={(e) => setBookingForm({ ...bookingForm, patientPhone: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-[24px] px-6 py-4 text-sm font-bold outline-none dark:text-white focus:ring-2 ring-blue-500/20"
                    placeholder="For appointment updates"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5 ml-4">Area / Address</label>
                  <textarea 
                    value={bookingForm.patientAddress}
                    onChange={(e) => setBookingForm({ ...bookingForm, patientAddress: e.target.value })}
                    className="w-full bg-gray-50 dark:bg-gray-800 border-none rounded-[24px] px-6 py-4 text-sm font-bold outline-none dark:text-white focus:ring-2 ring-blue-500/20"
                    rows={2}
                    required
                  />
                </div>
                <div className="flex gap-4 pt-4 shrink-0">
                  <button 
                    type="button" 
                    onClick={() => setShowBookingModal(false)}
                    className="flex-1 bg-gray-100 dark:bg-gray-800 text-gray-500 font-extrabold py-5 rounded-[24px] text-xs uppercase tracking-widest"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-2 bg-[#0a9396] text-white font-extrabold py-5 rounded-[24px] text-xs uppercase tracking-widest shadow-xl shadow-[#0a9396]/20 transition-all active:scale-95"
                  >
                    Request Booking
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}



        </AnimatePresence>

        <audio 
          ref={audioRef} 
          src={audioError ? "https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3" : "https://cdn.pixabay.com/audio/2022/03/15/audio_7833324c5b.mp3"} 
          loop 
          onError={(e) => {
            if (!audioError) {
              console.warn("[Alarm] Primary audio source failed, trying fallback", e);
              setAudioError(true);
            } else {
              console.error("[Alarm] All audio sources failed");
            }
          }}
        />

        {/* Custom Notification */}
        <AnimatePresence>
          {notification.show && (
            <motion.div
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 32 }}
              exit={{ opacity: 0, y: -50 }}
              className={`fixed top-12 left-1/2 -translate-x-1/2 z-[200] px-6 py-3 rounded-2xl shadow-2xl font-bold text-sm flex items-center gap-2 border ${
                notification.type === 'success' ? 'bg-green-500 text-white border-green-400' :
                notification.type === 'error' ? 'bg-red-500 text-white border-red-400' :
                'bg-blue-600 text-white border-blue-500'
              }`}
            >
              {notification.type === 'success' ? <Check size={18} /> : <Info size={18} />}
              {notification.message}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active Alarm Modal */}
        <AnimatePresence>
          {activeAlarm && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
            >
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                className="bg-white dark:bg-gray-900 w-full max-w-sm rounded-[40px] p-8 text-center shadow-2xl border-4 border-blue-500"
              >
                <div className="relative mb-8">
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="w-32 h-32 bg-blue-100 dark:bg-blue-900/30 rounded-full mx-auto flex items-center justify-center text-blue-600"
                  >
                    <Pill size={64} />
                  </motion.div>
                  <motion.div 
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ duration: 0.5, repeat: Infinity }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white p-3 rounded-full shadow-lg"
                  >
                    <Bell size={24} />
                  </motion.div>
                </div>

                <h2 className="text-3xl font-black dark:text-white mb-2">Medicine Time!</h2>
                <p className="text-gray-500 font-bold mb-6 uppercase tracking-widest text-xs">Time: {activeAlarm.timing}</p>
                
                <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-3xl mb-8 border border-gray-100 dark:border-white/5">
                  <p className="text-xl font-extrabold text-blue-600 dark:text-blue-400">{activeAlarm.reminder.medicineName || activeAlarm.reminder.name}</p>
                  <p className="text-sm font-bold text-gray-400 mt-1">Please take your medicine now</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => markMedicine(activeAlarm.reminder, activeAlarm.timing, 'missed')}
                    className="bg-gray-100 dark:bg-gray-800 text-gray-500 font-black py-4 rounded-2xl hover:bg-gray-200 transition-all flex flex-col items-center gap-1"
                  >
                    <X size={24} />
                    <span className="text-[10px] uppercase">Skip</span>
                  </button>
                  <button
                    onClick={() => markMedicine(activeAlarm.reminder, activeAlarm.timing, 'taken')}
                    className="bg-blue-600 text-white font-black py-4 rounded-2xl shadow-lg shadow-blue-600/30 hover:scale-105 transition-all flex flex-col items-center gap-1"
                  >
                    <Check size={24} />
                    <span className="text-[10px] uppercase">Taken</span>
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Navigation */}
        <nav className={`fixed bottom-0 left-0 right-0 border-t ${darkMode ? 'bg-gray-900 border-white/5' : 'bg-white/90 backdrop-blur-xl border-gray-100'} z-50 px-6 py-3 flex justify-between items-center pb-8 lg:hidden shadow-[0_-8px_30px_rgba(0,0,0,0.06)]`}>
          {[
            { id: "dashboard", icon: LayoutDashboard, label: "Home" },
            { id: "menu", icon: Menu, label: "Menu" },
            { id: "search", icon: Calendar, label: "Appt" },
            { id: "reports", icon: FileText, label: "Reports" },
            { id: "profile", icon: UserIcon, label: "Profile" }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                if (tab.id === 'menu') {
                  setIsSidebarOpen(true);
                } else {
                  setActiveTab(tab.id);
                  setIsSidebarOpen(false);
                }
              }}
              className={`flex flex-col items-center gap-1 transition-all ${
                activeTab === tab.id || (tab.id === 'menu' && isSidebarOpen) ? "text-blue-600" : "text-gray-400"
              }`}
            >
              <div className={`p-2 rounded-xl transition-all ${
                activeTab === tab.id || (tab.id === 'menu' && isSidebarOpen) ? "bg-blue-50 dark:bg-blue-900/30" : ""
              }`}>
                <tab.icon size={22} strokeWidth={activeTab === tab.id || (tab.id === 'menu' && isSidebarOpen) ? 2.5 : 2} />
              </div>
              <span className="text-[10px] font-black uppercase tracking-tight">{tab.label}</span>
            </button>
          ))}
        </nav>

      <AnimatePresence>
        {/* Modals and Overlays */}
        {showProfileModal && viewingProfile && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
             {/* Profile content stays mostly same but wrapped in dark mode */}
             <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white dark:bg-gray-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto custom-scrollbar"
              >
                <div className="bg-linear-to-r from-blue-600 to-blue-800 p-8 text-white relative">
                  <button 
                    onClick={() => setShowProfileModal(false)}
                    className="absolute top-4 right-4 text-white/60 hover:text-white"
                  >
                    <X size={24} />
                  </button>
                  <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="w-24 h-24 bg-white/20 rounded-3xl backdrop-blur-md flex items-center justify-center border border-white/30">
                      <UserIcon size={48} />
                    </div>
                    <div className="text-center md:text-left">
                      <h3 className="text-3xl font-extrabold">{viewingProfile.name}</h3>
                      <p className="text-white/80 font-bold uppercase tracking-widest text-sm mt-1">Dr. {viewingProfile.doctor_name}</p>
                    </div>
                  </div>
                </div>
                
                <div className="p-8 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6 text-gray-900 dark:text-gray-100">
                      <section>
                        <h4 className="text-[10px] font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-3">Clinic Info</h4>
                        <div className="space-y-4">
                          <p className="text-sm font-bold">{viewingProfile.address}, {viewingProfile.city}</p>
                          <p className="text-sm font-bold">{viewingProfile.contact_no}</p>
                        </div>
                      </section>
                    </div>
                  </div>
                  <div className="pt-6 border-t border-gray-100 dark:border-white/5">
                    <button 
                      onClick={() => { setShowProfileModal(false); setSelectedClinic(viewingProfile); setShowBookingModal(true); }}
                      className="w-full bg-blue-600 text-white font-extrabold py-4 rounded-2xl shadow-xl shadow-blue-600/20 flex items-center justify-center gap-3 hover:bg-blue-700 transition-all"
                    >
                      <Calendar size={20} /> Book Appointment Now
                    </button>
                  </div>
                </div>
              </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
    </>
  );
}
