import { useState, useEffect, useMemo } from "react";
import { 
  Search, 
  FilePlus as FileMedical, 
  User as UserMd, 
  Inbox, 
  Bell, 
  BellOff,
  Hospital, 
  MapPin, 
  Phone, 
  Share2, 
  Crown, 
  Star, 
  CheckCircle, 
  Stethoscope, 
  Calendar, 
  Send, 
  ChevronLeft, 
  CheckCircle2, 
  Check,
  X, 
  User, 
  FileText, 
  IndianRupee, 
  PenBox, 
  LogOut,
  ArrowRight,
  Clock,
  Mail,
  Trash2,
  MessageSquare,
  Users,
  TrendingUp,
  Activity,
  Plus,
  Pill,
  UserCheck,
  QrCode,
  ArrowLeft,
  FileSearch,
  LayoutDashboard,
  Smartphone,
  Wallet,
  History,
  AlertCircle,
  Image as ImageIcon,
  Share,
  Upload,
  Hash,
  Menu,
  BarChart3,
  PieChart as PieChartIcon,
  CalendarDays,
  Save,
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
  ShieldAlert,
  Moon,
  Sun,
  Home
} from "lucide-react";
import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import ConfirmationModal from "../../components/ui/ConfirmationModal";
import { formatISTDate, formatISTFull, formatISTTime, useLiveClock, getISTDateString } from "../../utils/dateUtils";
import { firebaseService } from "../../services/apiService";
import { db } from "../../firebase";
import { collection, query, where, getDocs, serverTimestamp } from "firebase/firestore";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
  Legend,
  LineChart,
  Line
} from 'recharts';

interface ClinicPanelProps {
  user: any;
  onLogout: () => void;
}

export default function ClinicPanel({ user, onLogout }: ClinicPanelProps) {
  const currentTime = useLiveClock();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [darkMode, setDarkMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [hospitals, setHospitals] = useState<any[]>([]);
  const [hospitalDetails, setHospitalDetails] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [supervisionRequests, setSupervisionRequests] = useState<any[]>([]);
  const [supervisedPatients, setSupervisedPatients] = useState<any[]>([]);
  const [patientUsers, setPatientUsers] = useState<any[]>([]);
  const [clinicDetails, setClinicDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filterLocation, setFilterLocation] = useState("all");
  const [filterDept, setFilterDept] = useState("all");
  const [selectedHospital, setSelectedHospital] = useState<any>(null);
  const [selectedHospitalDoctors, setSelectedHospitalDoctors] = useState<any[]>([]);
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showAddOPDModal, setShowAddOPDModal] = useState(false);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [showDigitalCardModal, setShowDigitalCardModal] = useState(false);
  const [showHealthTipModal, setShowHealthTipModal] = useState(false);
  const [showEndDayModal, setShowEndDayModal] = useState(false);
  const [showGeoCampaignModal, setShowGeoCampaignModal] = useState(false);
  const [marketingSearch, setMarketingSearch] = useState("");
  const [marketingFilter, setMarketingFilter] = useState("all"); // all, bp, sugar, regular
  const [geoCampaignForm, setGeoCampaignForm] = useState({
    targetArea: "",
    message: "नमस्कार,\n\nआमच्या क्लिनिकमध्ये खास आरोग्य शिबिर आयोजित केले आहे. अधिक माहितीसाठी संपर्क साधा.\n\n- Carebridge+"
  });
  const [allOpdRecords, setAllOpdRecords] = useState<any[]>([]);
  const [allCreditRecords, setAllCreditRecords] = useState<any[]>([]);
  const [allPaymentHistory, setAllPaymentHistory] = useState<any[]>([]);
  const [dailySummaries, setDailySummaries] = useState<any[]>([]);
  const [digitalCards, setDigitalCards] = useState<any[]>([]);
  const [healthTips, setHealthTips] = useState<any[]>([]);
  const [cardView, setCardView] = useState<'gallery' | 'create'>('gallery');
  const [tipView, setTipView] = useState<'gallery' | 'create'>('gallery');
  const [cardEditor, setCardEditor] = useState({
    clinicName: "",
    drName: "",
    visitingDr: "",
    date: "",
    time: "",
    address: "",
    facilities: "",
    offer: "",
    contactNo: "",
    bgColor1: "#005f73",
    bgColor2: "#0a9396"
  });
  const [tipEditor, setTipEditor] = useState({
    title: "Health Tip",
    content: "Stay hydrated and exercise regularly.",
    bgColor1: "#9b2226",
    bgColor2: "#ae2012"
  });
  const [selectedPatients, setSelectedPatients] = useState<string[]>([]);
  const [opdQueue, setOpdQueue] = useState<any[]>([]);
  const [opdFilter, setOpdFilter] = useState<'all' | 'requested' | 'waiting' | 'consulting' | 'completed'>('all');
  const [creditRecords, setCreditRecords] = useState<any[]>([]);
  const [creditSearch, setCreditSearch] = useState("");
  const [creditView, setCreditView] = useState<'tracker' | 'report'>('tracker');
  const [selectedCreditPatient, setSelectedCreditPatient] = useState<any>(null);
  const [lastReferralData, setLastReferralData] = useState<any>(null);
  const [referralForm, setReferralForm] = useState({
    patientName: "",
    patientAge: "",
    patientPhone: "",
    patientGender: "M",
    patientCondition: "Stable",
    department: "",
    doctorId: "",
    doctorName: "",
    diagnosis: "",
    note: "",
    economicalCondition: "",
    applicableScheme: ""
  });
  const [opdForm, setOpdForm] = useState({
    patientName: "",
    patientAge: "",
    patientPhone: "",
    patientGender: "M",
    weight: "",
    bp: "",
    sugar: "",
    temp: "",
    complaint: "",
    patientArea: "",
    diagnosis: "",
    cashAmount: "",
    phonePeAmount: "",
    creditAmount: "",
    status: "waiting",
    token: 0
  });
  const [isTokenSystemEnabled, setIsTokenSystemEnabled] = useState(true);
  const [patientSearchQuery, setPatientSearchQuery] = useState("");
  const [paymentForm, setPaymentForm] = useState({
    totalAmount: "",
    paidAmount: "",
    balance: 0,
    paymentMode: "cash", // "cash", "phonepe", "credit"
    note: ""
  });
  const [opdHistoryDate, setOpdHistoryDate] = useState(getISTDateString());
  const [showOpdHistory, setShowOpdHistory] = useState(false);
  const [showFinanceSummary, setShowFinanceSummary] = useState(false);
  const [sendTokenEnabled, setSendTokenEnabled] = useState(true);
  const [opdHistory, setOpdHistory] = useState<any[]>([]);
  const [opdHistorySearch, setOpdHistorySearch] = useState("");
  const [appointments, setAppointments] = useState<any[]>([]);
  const [appointmentSearch, setAppointmentSearch] = useState("");
  const opdTrendData = useMemo(() => {
    const last10Days: any[] = [];
    for (let i = 9; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getISTDateString(d);
      const count = allOpdRecords.filter(p => p.date === dateStr).length;
      last10Days.push({
        date: dateStr.split('-').slice(1).reverse().join('/'), // DD/MM
        count: count
      });
    }
    return last10Days;
  }, [allOpdRecords]);
  const [reportDateFrom, setReportDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return getISTDateString(d);
  });
  const [reportDateTo, setReportDateTo] = useState(getISTDateString());
  const [messageForm, setMessageForm] = useState({
    recipient_id: "",
    recipient_role: "hospital",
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

  useEffect(() => {
    const acceptedRequests = supervisionRequests.filter(r => r.status === 'accepted');
    if (acceptedRequests.length === 0) {
      setSupervisedPatients([]);
      return;
    }

    const patientIds = acceptedRequests.map(r => r.patientId);
    
    // Fetch patient details, medicine history, and health logs for supervised patients
    const fetchSupervisedData = async () => {
      try {
        const patientsData = await Promise.all(patientIds.map(async (pid) => {
          const patientUser = patientUsers.find(p => p.id === pid);
          
          // Fetch medicine history
          const medQuery = query(collection(db, 'medicine_history'), where('userId', '==', pid));
          const medSnap = await getDocs(medQuery);
          const medHistory = medSnap.docs.map(d => ({ id: d.id, ...d.data() }));
          
          // Fetch health logs
          const logQuery = query(collection(db, 'health_logs'), where('userId', '==', pid));
          const logSnap = await getDocs(logQuery);
          const logs = logSnap.docs.map(d => ({ id: d.id, ...d.data() }));

          return {
            id: pid,
            name: patientUser?.name || "Unknown Patient",
            phone: patientUser?.phone || "N/A",
            medHistory,
            logs
          };
        }));
        setSupervisedPatients(patientsData);
      } catch (err) {
        console.error("Error fetching supervised data:", err);
      }
    };

    fetchSupervisedData();
  }, [supervisionRequests, patientUsers]);

  // Profile Edit State
  const [profileForm, setProfileForm] = useState({
    name: "",
    address: "",
    doctor_name: "",
    specialization: "",
    qualification: "",
    reg_no: "",
    contact_no: "",
    email: "",
    website: "",
    category: "General Clinic",
    department: "",
    fees: "",
    facilities: ["OPD"],
    visiting_doctors: [
      { name: "", qualification: "", department: "", time: "" }
    ],
    hours: {
      Monday: { open: "09:00", close: "21:00", closed: false },
      Tuesday: { open: "09:00", close: "21:00", closed: false },
      Wednesday: { open: "09:00", close: "21:00", closed: false },
      Thursday: { open: "09:00", close: "21:00", closed: false },
      Friday: { open: "09:00", close: "21:00", closed: false },
      Saturday: { open: "09:00", close: "18:00", closed: false },
      Sunday: { open: "09:00", close: "13:00", closed: true },
    },
    gallery: [] as string[]
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // History Filter State
  const [referralView, setReferralView] = useState("active"); // "active" or "history"
  const [historySearch, setHistorySearch] = useState("");
  const [historyDateFrom, setHistoryDateFrom] = useState("");
  const [historyDateTo, setHistoryDateTo] = useState("");
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'info' | 'warning' | 'danger';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: 'info',
    onConfirm: () => {}
  });

  useEffect(() => {
    setLoading(true);
    
    // Subscriptions for real-time updates
    const unsubUsers = firebaseService.subscribeToCollection('users', (data) => {
      setHospitals(data.filter(u => u.role === 'hospital' && u.status === 'active'));
      setPatientUsers(data.filter(u => u.role === 'patient'));
    });

    const unsubHospDetails = firebaseService.subscribeToCollection('hospital_details', (data) => {
      setHospitalDetails(data);
    });

    const unsubReferrals = firebaseService.subscribeToCollection(
      'referrals', 
      (data) => {
        const sorted = [...data].sort((a, b) => {
          const dateA = a.createdAt?.seconds || (a.createdAt instanceof Date ? a.createdAt.getTime() : 0);
          const dateB = b.createdAt?.seconds || (b.createdAt instanceof Date ? b.createdAt.getTime() : 0);
          return dateB - dateA;
        });
        setReferrals(sorted);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );
    
    const unsubMessages = firebaseService.subscribeToCollection('messages', (data) => {
      setMessages(data.filter(m => m.receiverId === String(user.id) || m.senderId === String(user.id)));
    });

    const unsubOPD = firebaseService.subscribeToCollection(
      'opd_queue', 
      (data) => {
        const today = getISTDateString();
        // Show patients for today OR any patient with 'requested' status (to not miss old requests)
        // Ensure clinicId filter is strictly compared
        const filtered = data.filter(p => {
          const isActiveStatus = ['requested', 'waiting', 'consulting'].includes(p.status);
          const isToday = p.date === today;
          return (isActiveStatus || isToday) && String(p.clinicId) === String(user.id);
        });
        
        const sorted = [...filtered].sort((a, b) => {
          // Status priority: requested (0), consulting (1), waiting (2), completed (3)
          const statusOrder: Record<string, number> = {
            'requested': 0,
            'consulting': 1,
            'waiting': 2,
            'completed': 3,
            'denied': 4
          };
          
          const orderA = statusOrder[a.status] ?? 99;
          const orderB = statusOrder[b.status] ?? 99;
          
          if (orderA !== orderB) return orderA - orderB;
          
          // Same status sorting
          if (a.status === 'requested') {
            // Newest requests at the top of requested section
            const timeA = a.createdAt?.seconds || (a.createdAt instanceof Date ? a.createdAt.getTime() / 1000 : 0);
            const timeB = b.createdAt?.seconds || (b.createdAt instanceof Date ? b.createdAt.getTime() / 1000 : 0);
            return timeB - timeA;
          }
          
          // For waiting/consulting/completed, sort by token ascending
          return (a.token || 0) - (b.token || 0);
        });

        setOpdQueue(sorted);
        setAllOpdRecords(data);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );

    const unsubCredit = firebaseService.subscribeToCollection(
      'credit_records', 
      (data) => {
        const filtered = data.filter(r => (r.balance || 0) > 0);
        const sorted = [...filtered].sort((a, b) => {
          const dateA = a.createdAt?.seconds || (a.createdAt instanceof Date ? a.createdAt.getTime() : 0);
          const dateB = b.createdAt?.seconds || (b.createdAt instanceof Date ? b.createdAt.getTime() : 0);
          return dateB - dateA;
        });
        setCreditRecords(sorted);
        setAllCreditRecords(data);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );

    const unsubPaymentHistory = firebaseService.subscribeToCollection(
      'credit_payment_history', 
      (data) => {
        setAllPaymentHistory(data);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );

    const unsubCards = firebaseService.subscribeToCollection(
      'digital_cards', 
      (data) => {
        setDigitalCards(data);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );

    const unsubTips = firebaseService.subscribeToCollection(
      'health_tips', 
      (data) => {
        setHealthTips(data);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );

    const unsubSummaries = firebaseService.subscribeToCollection(
      'daily_summaries', 
      (data) => {
        setDailySummaries(data);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );

    const unsubSupervision = firebaseService.subscribeToCollection(
      'supervision_requests', 
      (data) => {
        setSupervisionRequests(data);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );

    const unsubAppointments = firebaseService.subscribeToCollection(
      'appointments',
      (data) => {
        console.log("[ClinicPanel] Appointments received:", data.length);
        const sorted = [...data].sort((a,b) => {
          const dateA = a.createdAt?.seconds || (a.createdAt instanceof Date ? a.createdAt.getTime() : 0);
          const dateB = b.createdAt?.seconds || (b.createdAt instanceof Date ? b.createdAt.getTime() : 0);
          return dateB - dateA;
        });
        setAppointments(sorted);
      },
      [{ field: 'clinicId', operator: '==', value: String(user.id) }]
    );

    // Fetch clinic details
    const fetchClinicDetails = async () => {
      try {
        const q = query(collection(db, 'clinic_details'), where('userId', '==', String(user.id)));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const details = { id: snap.docs[0].id, ...snap.docs[0].data() } as any;
          setClinicDetails(details);
          setProfileForm({
            name: user.name || "",
            address: details.address || "",
            doctor_name: details.doctor_name || "",
            specialization: details.specialization || "",
            qualification: details.qualification || "",
            reg_no: details.reg_no || "",
            contact_no: details.contact_no || "",
            email: details.email || "",
            website: details.website || "",
            category: details.category || "General Clinic",
            department: details.department || "",
            fees: details.fees || "",
            facilities: Array.isArray(details.facilities) ? details.facilities : ["OPD"],
            visiting_doctors: Array.isArray(details.visiting_doctors) ? details.visiting_doctors : [
              { name: "", qualification: "", department: "", time: "" }
            ],
            hours: details.hours || {
              Monday: { open: "09:00", close: "21:00", closed: false },
              Tuesday: { open: "09:00", close: "21:00", closed: false },
              Wednesday: { open: "09:00", close: "21:00", closed: false },
              Thursday: { open: "09:00", close: "21:00", closed: false },
              Friday: { open: "09:00", close: "21:00", closed: false },
              Saturday: { open: "09:00", close: "18:00", closed: false },
              Sunday: { open: "09:00", close: "13:00", closed: true },
            },
            gallery: details.gallery || []
          });
          // Initialize card editor
          setCardEditor(prev => ({
            ...prev,
            clinicName: user.name || "",
            drName: details.doctor_name || "",
            address: details.address || "",
            contactNo: details.contact_no || user.phone || ""
          }));
        }
        setLoading(false);
      } catch (err) {
        console.error("Error fetching clinic details:", err);
        setLoading(false);
      }
    };

    fetchClinicDetails();

    return () => {
      unsubUsers();
      unsubHospDetails();
      unsubReferrals();
      unsubMessages();
      unsubOPD();
      unsubCredit();
      unsubPaymentHistory();
      unsubCards();
      unsubTips();
      unsubSummaries();
      unsubSupervision();
      unsubAppointments();
    };
  }, [user.id]);

  useEffect(() => {
    if (!selectedHospital?.id) {
      setSelectedHospitalDoctors([]);
      return;
    }

    const fetchDoctors = async () => {
      try {
        const q = query(collection(db, 'doctors'), where('hospitalId', '==', String(selectedHospital.id)));
        const snap = await getDocs(q);
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        setSelectedHospitalDoctors(docs);
      } catch (err) {
        console.error("Error fetching hospital doctors:", err);
      }
    };

    fetchDoctors();
  }, [selectedHospital?.id]);

  const handleProfileSave = async () => {
    try {
      const { name, ...otherDetails } = profileForm;
      const detailsData = {
        ...otherDetails,
        userId: String(user.id)
      };

      if (clinicDetails?.id) {
        await firebaseService.updateDocument('clinic_details', clinicDetails.id, detailsData);
      } else {
        await firebaseService.addDocument('clinic_details', detailsData);
      }

      // Also update user name if changed
      await firebaseService.updateDocument('users', String(user.id), {
        name: profileForm.name
      });

      setConfirmModal({
        isOpen: true,
        title: "Success",
        message: "Profile updated successfully!",
        type: 'info',
        onConfirm: () => {}
      });
      setIsEditingProfile(false);
    } catch (err) {
      console.error("Error saving profile:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Error saving profile. Please try again.",
        type: 'danger',
        onConfirm: () => {}
      });
    }
  };

  const handleReferralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const referralData = {
        ...referralForm,
        clinicId: String(user.id),
        clinicName: user.name,
        clinicContact: clinicDetails?.contact_no || "",
        hospitalId: String(selectedHospital.id),
        hospitalName: selectedHospital.name,
        hospitalCity: selectedHospital.city,
        hospitalAddress: selectedHospital.address || "",
        hospitalHelpline: selectedHospital.helpline || "",
        status: 'pending'
      };

      await firebaseService.addDocument('referrals', referralData);
      
      setLastReferralData(referralData);
      setShowReferralModal(false);
      setShowSuccessModal(true);
      
      setReferralForm({
        patientName: "",
        patientAge: "",
        patientPhone: "",
        patientGender: "M",
        patientCondition: "Stable",
        department: "",
        doctorId: "",
        doctorName: "",
        diagnosis: "",
        note: "",
        economicalCondition: "",
        applicableScheme: ""
      });
    } catch (err) {
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Error submitting referral",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const sendWhatsAppNotification = (ref: any) => {
    if (!ref || !ref.patientPhone) return;
    
    const message = `नमस्कार *${ref.patientName}*,\n\nतुम्हाला *${ref.hospitalName}* कडे रेफर करण्यात आले आहे.\n\n*पत्ता:* ${ref.hospitalAddress || ref.hospitalCity}\n*संपर्क (Reception):* ${ref.hospitalHelpline}\n\n- Carebridge+ कडून शुभेच्छा.`;
    
    const encodedMessage = encodeURIComponent(message);
    const phone = ref.patientPhone.length === 10 ? `91${ref.patientPhone}` : ref.patientPhone;
    const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
  };

  const handleSelectPatient = (p: any) => {
    setOpdForm({
      ...opdForm,
      patientName: p.name || "",
      patientAge: p.age || "",
      patientPhone: p.phone || "",
      patientGender: p.gender || "M",
      patientArea: p.area || "",
      weight: p.weight || "",
      bp: p.bp || "",
      sugar: p.sugar || "",
      temp: p.temp || "",
      complaint: p.complaint || ""
    });
    setPatientSearchQuery("");
  };

  const handleOPDSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const nextToken = isTokenSystemEnabled 
        ? (opdQueue.length > 0 ? Math.max(...opdQueue.map(p => Number(p.token) || 0)) + 1 : 1)
        : 0;
      const today = getISTDateString();
      
      // Calculate visit count for this patient
      const patientHistory = allOpdRecords.filter(p => p.patientPhone === opdForm.patientPhone);
      const visitCount = patientHistory.length + 1;

      const cash = parseFloat(opdForm.cashAmount) || 0;
      const phonepe = parseFloat(opdForm.phonePeAmount) || 0;
      const credit = parseFloat(opdForm.creditAmount) || 0;
      const total = cash + phonepe + credit;

      const opdData = {
        ...opdForm,
        cashAmount: cash,
        phonePeAmount: phonepe,
        creditAmount: credit,
        paymentAmount: total, // Keep for backward compatibility if needed
        clinicId: String(user.id),
        clinicName: user.name,
        date: today,
        token: nextToken,
        visitCount: visitCount,
        createdAt: new Date()
      };

      await firebaseService.addDocument('opd_queue', opdData);

      // Record in payment history if any payment made
      if (cash > 0) {
        await firebaseService.addDocument('credit_payment_history', {
          clinicId: String(user.id),
          patientName: opdForm.patientName,
          patientPhone: opdForm.patientPhone,
          paidAmount: cash,
          paymentMode: 'cash',
          type: 'OPD',
          createdAt: new Date()
        });
      }
      if (phonepe > 0) {
        await firebaseService.addDocument('credit_payment_history', {
          clinicId: String(user.id),
          patientName: opdForm.patientName,
          patientPhone: opdForm.patientPhone,
          paidAmount: phonepe,
          paymentMode: 'phonepe',
          type: 'OPD',
          createdAt: new Date()
        });
      }
      if (credit > 0) {
        await firebaseService.addDocument('credit_records', {
          clinicId: String(user.id),
          patientName: opdForm.patientName,
          patientPhone: opdForm.patientPhone,
          totalAmount: total,
          paidAmount: cash + phonepe,
          balance: credit,
          paymentMode: 'credit',
          status: 'pending',
          createdAt: new Date()
        });
      }
      
      // Refresh history if viewing today's history
      if (showOpdHistory && opdHistoryDate === today) {
        fetchOPDHistory(today);
      }
      
      setShowAddOPDModal(false);
      setOpdForm({
        patientName: "",
        patientAge: "",
        patientPhone: "",
        patientGender: "M",
        weight: "",
        bp: "",
        sugar: "",
        temp: "",
        complaint: "",
        patientArea: "",
        diagnosis: "",
        cashAmount: "",
        phonePeAmount: "",
        creditAmount: "",
        status: "waiting",
        token: 0
      });
      setPatientSearchQuery("");
      
      // Optional: Send WhatsApp to patient about their token
      if (sendTokenEnabled && opdForm.patientPhone && isTokenSystemEnabled) {
        const msg = `नमस्कार *${opdForm.patientName}*,\n\nतुमची *${user.name}* क्लिनिकमध्ये ओपीडी नोंदणी यशस्वी झाली आहे.\n\n*तुमचा टोकन नंबर:* ${nextToken}\n*सध्याचा टोकन:* ${opdQueue.find(p => p.status === 'consulting')?.token || 'सुरू व्हायचा आहे'}\n\nकृपया वेळेवर उपस्थित राहा.\n- Carebridge+ कडून शुभेच्छा.`;
        const encoded = encodeURIComponent(msg);
        const phone = opdForm.patientPhone.length === 10 ? `91${opdForm.patientPhone}` : opdForm.patientPhone;
        window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
      }

      setConfirmModal({
        isOpen: true,
        title: "Success",
        message: "Patient added to OPD queue successfully!",
        type: 'info',
        onConfirm: () => {}
      });
    } catch (err) {
      console.error("Error adding to OPD queue:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Failed to add patient to queue. Please try again.",
        type: 'danger',
        onConfirm: () => {}
      });
    }
  };

  const handleAcceptOnlineAppointment = async (apt: any) => {
    try {
      const nextToken = isTokenSystemEnabled 
        ? (opdQueue.length > 0 ? Math.max(...opdQueue.map(p => Number(p.token) || 0)) + 1 : 1)
        : 0;

      // 1. Update Appointment status
      await firebaseService.updateDocument('appointments', apt.id, {
        status: 'confirmed'
      });

      // 2. Add to OPD Queue
      await firebaseService.addDocument('opd_queue', {
        clinicId: String(user.id),
        clinicName: user.name,
        patientName: apt.patientName,
        patientAge: apt.patientAge || "",
        patientPhone: apt.patientPhone,
        patientGender: apt.patientGender || "M",
        patientArea: apt.patientAddress || apt.patientArea || "",
        status: 'waiting',
        token: nextToken,
        date: apt.appointmentDate || getISTDateString(),
        createdAt: serverTimestamp(),
        type: 'online',
        appointmentId: apt.id
      });

      // 3. Send WhatsApp confirmation (User Requested Format)
      if (apt.patientPhone) {
        const drName = clinicDetails?.doctor_name ? `Dr. ${clinicDetails.doctor_name}` : "Doctor";
        const msg = `Welcome to *${user.name}*, ${drName}\nThank you for booking appointment, your token number is *${nextToken}*\nPlease visit on time\nThank you!`;
        const encoded = encodeURIComponent(msg);
        const phone = apt.patientPhone.length === 10 ? `91${apt.patientPhone}` : apt.patientPhone;
        window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
      }

      setConfirmModal({
        isOpen: true,
        title: "Accepted",
        message: `Appointment accepted! Token #${nextToken} assigned and WhatsApp sent.`,
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    } catch (err) {
      console.error("Error accepting online appointment:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Failed to accept appointment",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const handleDenyOnlineAppointment = async (apt: any) => {
    try {
      await firebaseService.updateDocument('appointments', apt.id, {
        status: 'cancelled'
      });
      setConfirmModal({
        isOpen: true,
        title: "Rejected",
        message: "Appointment rejected",
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    } catch (err) {
      console.error("Error denying appointment:", err);
    }
  };

  const handleOPDStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await firebaseService.updateDocument('opd_queue', id, { status: newStatus });
    } catch (err) {
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Error updating status",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const handleAcceptAppointment = async (patient: any) => {
    try {
      const nextToken = isTokenSystemEnabled 
        ? (opdQueue.length > 0 ? Math.max(...opdQueue.map(p => Number(p.token) || 0)) + 1 : 1)
        : 0;

      // 1. Update OPD Queue status, assign token, and move to today's date
      // ONLY update date to today if it's not already set to a future date
      await firebaseService.updateDocument('opd_queue', patient.id, { 
        status: 'waiting',
        token: nextToken,
        date: patient.date || getISTDateString()
      });

      // 2. Update Appointment status if appointmentId exists
      if (patient.appointmentId) {
        await firebaseService.updateDocument('appointments', patient.appointmentId, {
          status: 'confirmed'
        });
      }

      // 3. Send WhatsApp confirmation (Requested Format)
      if (patient.patientPhone) {
        const drName = clinicDetails?.doctor_name ? `Dr. ${clinicDetails.doctor_name}` : "Doctor";
        const msg = `Welcome to *${user.name}*,\n${drName},\n\nYour appointment is confirmed\nYour token number is *${nextToken}*\n\nPlease visit on time`;
        const encoded = encodeURIComponent(msg);
        const phone = patient.patientPhone.length === 10 ? `91${patient.patientPhone}` : patient.patientPhone;
        window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
      }

      setConfirmModal({
        isOpen: true,
        title: "Accepted",
        message: `Appointment accepted! Token #${nextToken} assigned and WhatsApp sent.`,
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    } catch (err) {
      console.error("Error accepting appointment:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Failed to accept appointment.",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const handleDenyAppointment = async (patient: any) => {
    try {
      // 1. Update OPD Queue status
      await firebaseService.updateDocument('opd_queue', patient.id, { 
        status: 'denied'
      });

      // 2. Update Appointment status if appointmentId exists
      if (patient.appointmentId) {
        await firebaseService.updateDocument('appointments', patient.appointmentId, {
          status: 'denied'
        });
      }

      setConfirmModal({
        isOpen: true,
        title: "Denied",
        message: `Appointment for ${patient.patientName} has been denied.`,
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    } catch (err) {
      console.error("Error denying appointment:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Failed to deny appointment.",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const handleOPDDelete = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Remove Patient",
      message: "Are you sure you want to remove this patient from the queue?",
      type: 'danger',
      onConfirm: async () => {
        try {
          await firebaseService.deleteDocument('opd_queue', id);
          setConfirmModal({ ...confirmModal, isOpen: false });
        } catch (err) {
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Error deleting from queue",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
        }
      }
    });
  };

  const handleCreditDelete = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Delete Credit Record",
      message: "Are you sure you want to delete this credit record? This action cannot be undone.",
      type: 'danger',
      onConfirm: async () => {
        try {
          await firebaseService.deleteDocument('credit_records', id);
          setConfirmModal({ ...confirmModal, isOpen: false });
        } catch (error) {
          console.error("Error deleting credit record:", error);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Failed to delete record. Please try again.",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
        }
      }
    });
  };

  const shareClinicCard = () => {
    const msg = `नमस्कार,\n\nमी *Dr. ${clinicDetails?.doctor_name || user.name}* बोलत आहे.\n\n*आमचे क्लिनिक:* ${user.name}\n*पत्ता:* ${clinicDetails?.address || 'उपलब्ध नाही'}\n*संपर्क:* ${clinicDetails?.contact_no || 'उपलब्ध नाही'}\n*वेळ:* सकाळी १० ते २, संध्याकाळी ५ ते ९\n\nआम्ही आता *Carebridge+* द्वारे डिजिटल सेवा देत आहोत. अधिक माहितीसाठी संपर्क करा.`;
    const encoded = encodeURIComponent(msg);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  const requestGoogleReview = (patientName: string, phone: string) => {
    const msg = `नमस्कार *${patientName}*,\n\nतुमचा आजचा *${user.name}* मधील अनुभव कसा होता? कृपया आम्हाला गुगलवर रेटिंग देऊन तुमचा अभिप्राय कळवा. यामुळे आम्हाला अधिक चांगली सेवा देण्यास मदत होईल.\n\n*रिव्ह्यू लिंक:* https://g.page/r/your-google-review-link/review\n\nधन्यवाद!\n- Carebridge+`;
    const encoded = encodeURIComponent(msg);
    const formattedPhone = phone.length === 10 ? `91${phone}` : phone;
    window.open(`https://wa.me/${formattedPhone}?text=${encoded}`, '_blank');
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCreditPatient) return;
    
    try {
      const total = Number(paymentForm.totalAmount);
      const paid = Number(paymentForm.paidAmount);
      const balance = total - paid;

      // Calculate new total balance if it's a grouped payment
      let newTotalBalance = balance;
      if (selectedCreditPatient.isGrouped) {
        const currentGroup = groupedCreditRecords.find(g => g.patientPhone === selectedCreditPatient.patientPhone);
        newTotalBalance = (currentGroup?.totalBalance || 0) - paid;
      }

      const isOpdPatient = selectedCreditPatient.id && opdQueue.find(p => p.id === selectedCreditPatient.id);
      
      if (paid > 0) {
        if (isOpdPatient && paid === (Number(selectedCreditPatient.cashAmount) || 0) + (Number(selectedCreditPatient.phonePeAmount) || 0)) {
          // Record split payments from OPD form
          if (Number(selectedCreditPatient.cashAmount) > 0) {
            await firebaseService.addDocument('credit_payment_history', {
              clinicId: String(user.id),
              patientName: selectedCreditPatient.patientName,
              patientPhone: selectedCreditPatient.patientPhone,
              paidAmount: Number(selectedCreditPatient.cashAmount),
              paymentMode: 'cash',
              note: paymentForm.note || 'OPD Visit (Cash)',
              type: 'OPD',
              createdAt: new Date()
            });
          }
          if (Number(selectedCreditPatient.phonePeAmount) > 0) {
            await firebaseService.addDocument('credit_payment_history', {
              clinicId: String(user.id),
              patientName: selectedCreditPatient.patientName,
              patientPhone: selectedCreditPatient.patientPhone,
              paidAmount: Number(selectedCreditPatient.phonePeAmount),
              paymentMode: 'phonepe',
              note: paymentForm.note || 'OPD Visit (PhonePe)',
              type: 'OPD',
              createdAt: new Date()
            });
          }
        } else {
          // Record single payment from modal
          await firebaseService.addDocument('credit_payment_history', {
            clinicId: String(user.id),
            patientName: selectedCreditPatient.patientName,
            patientPhone: selectedCreditPatient.patientPhone,
            paidAmount: paid,
            paymentMode: paymentForm.paymentMode,
            note: paymentForm.note,
            type: isOpdPatient ? 'OPD' : 'Credit',
            createdAt: new Date()
          });
        }
      }

      let isCleared = false;
      if (selectedCreditPatient.isGrouped) {
        const currentGroup = groupedCreditRecords.find(g => g.patientPhone === selectedCreditPatient.patientPhone);
        if (currentGroup) {
          if (newTotalBalance <= 0) {
            // Patient cleared all credits - delete their history as requested
            const deletePromises = currentGroup.records.map((r: any) => 
              firebaseService.deleteDocument('credit_records', r.id)
            );
            await Promise.all(deletePromises);
            isCleared = true;
          } else {
            // Partial payment - update the oldest records first or just add a negative balance record to offset
            // The current system seems to add new records with balance. 
            // To keep it simple and consistent with how groupedCreditRecords works (summing balances),
            // we add a "payment" record with a negative balance.
            await firebaseService.addDocument('credit_records', {
              clinicId: String(user.id),
              patientName: selectedCreditPatient.patientName,
              patientPhone: selectedCreditPatient.patientPhone,
              totalAmount: 0,
              paidAmount: paid,
              balance: -paid,
              paymentMode: paymentForm.paymentMode,
              note: paymentForm.note || "Group payment",
              status: 'paid',
              createdAt: new Date()
            });
          }
        }
      } else {
        // Add the new payment/credit record for a single patient from OPD queue
        await firebaseService.addDocument('credit_records', {
          clinicId: String(user.id),
          patientName: selectedCreditPatient.patientName,
          patientPhone: selectedCreditPatient.patientPhone,
          totalAmount: total,
          paidAmount: paid,
          balance: balance,
          paymentMode: paymentForm.paymentMode,
          note: paymentForm.note,
          status: balance > 0 ? 'pending' : 'paid',
          createdAt: new Date()
        });
      }

      // If it was from OPD queue, update status and payment details
      if (selectedCreditPatient.id) {
        const opdPatient = opdQueue.find(p => p.id === selectedCreditPatient.id);
        if (opdPatient) {
          const updateData: any = { status: 'completed' };
          
          // Update payment amounts in opd_queue if they were 0 or changed
          if (paymentForm.paymentMode === 'cash') {
            updateData.cashAmount = (Number(opdPatient.cashAmount) || 0) + paid;
          } else if (paymentForm.paymentMode === 'phonepe') {
            updateData.phonePeAmount = (Number(opdPatient.phonePeAmount) || 0) + paid;
          } else if (paymentForm.paymentMode === 'credit') {
            updateData.creditAmount = (Number(opdPatient.creditAmount) || 0) + balance;
          }
          
          updateData.paymentAmount = (Number(opdPatient.paymentAmount) || 0) + paid;
          
          await firebaseService.updateDocument('opd_queue', selectedCreditPatient.id, updateData);
        }
      }

      setShowCreditModal(false);
      setSelectedCreditPatient(null);
      setPaymentForm({ totalAmount: "", paidAmount: "", balance: 0, paymentMode: "cash", note: "" });
      setConfirmModal({
        isOpen: true,
        title: "Success",
        message: isCleared ? "Credit cleared and history automatically deleted!" : "Payment record saved successfully!",
        type: 'info',
        onConfirm: () => {}
      });
    } catch (err) {
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Error saving payment record",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const sendCreditReminder = (record: any) => {
    const msg = `नमस्कार *${record.patientName}*,\n\nतुमच्या *${user.name}* क्लिनिकमधील उपचारांची *₹${record.balance}* फी प्रलंबित आहे. कृपया पुढच्या वेळी येताना किंवा ऑनलाईन जमा करावी. धन्यवाद!\n\n- Carebridge+`;
    const encoded = encodeURIComponent(msg);
    const phone = record.patientPhone.length === 10 ? `91${record.patientPhone}` : record.patientPhone;
    window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
  };

  const todayFinance = useMemo(() => {
    const opdCash = opdQueue.reduce((acc, curr) => acc + (Number(curr.cashAmount) || 0), 0);
    const opdPhonePe = opdQueue.reduce((acc, curr) => acc + (Number(curr.phonePeAmount) || 0), 0);
    const opdCredit = opdQueue.reduce((acc, curr) => acc + (Number(curr.creditAmount) || 0), 0);
    
    const creditPaymentsCash = allPaymentHistory.filter(r => {
      const rDate = r.createdAt?.seconds 
        ? getISTDateString(new Date(r.createdAt.seconds * 1000))
        : (r.createdAt instanceof Date ? getISTDateString(r.createdAt) : '');
      return rDate === getISTDateString() && r.paymentMode === 'cash' && r.type !== 'OPD';
    }).reduce((acc, curr) => acc + (Number(curr.paidAmount) || 0), 0);

    const creditPaymentsPhonePe = allPaymentHistory.filter(r => {
      const rDate = r.createdAt?.seconds 
        ? getISTDateString(new Date(r.createdAt.seconds * 1000))
        : (r.createdAt instanceof Date ? getISTDateString(r.createdAt) : '');
      return rDate === getISTDateString() && r.paymentMode === 'phonepe' && r.type !== 'OPD';
    }).reduce((acc, curr) => acc + (Number(curr.paidAmount) || 0), 0);

    return {
      cash: opdCash + creditPaymentsCash,
      phonePe: opdPhonePe + creditPaymentsPhonePe,
      credit: opdCredit,
      totalPaid: opdCash + opdPhonePe + creditPaymentsCash + creditPaymentsPhonePe,
      totalBill: opdCash + opdPhonePe + opdCredit + creditPaymentsCash + creditPaymentsPhonePe,
      patientCount: opdQueue.length
    };
  }, [allPaymentHistory, opdQueue]);

  const handleEndDay = async () => {
    try {
      const today = getISTDateString();
      
      // Check if already closed
      if (dailySummaries.find(s => s.date === today && s.isClosed)) {
      setConfirmModal({
        isOpen: true,
        title: "Day Already Closed",
        message: "Day is already closed!",
        type: 'warning',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
        return;
      }

      await firebaseService.addDocument('daily_summaries', {
        clinicId: String(user.id),
        date: today,
        totalOPD: todayFinance.patientCount,
        totalCash: todayFinance.cash,
        totalPhonePe: todayFinance.phonePe,
        totalCredit: todayFinance.credit,
        totalCollection: todayFinance.totalPaid,
        isClosed: true,
        createdAt: new Date()
      });

      setShowEndDayModal(false);
      setConfirmModal({
        isOpen: true,
        title: "Success",
        message: "Day closed and summary saved successfully!",
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    } catch (err) {
      console.error("Error saving daily summary:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Failed to save daily summary.",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const reportFilteredData = useMemo(() => {
    const today = getISTDateString();
    const liveToday = {
      date: today,
      totalOPD: todayFinance.patientCount,
      totalCash: todayFinance.cash,
      totalPhonePe: todayFinance.phonePe,
      totalCredit: todayFinance.credit,
      totalCollection: todayFinance.totalPaid,
      isLive: true
    };

    const summaries = [...dailySummaries];
    const todayIndex = summaries.findIndex(s => s.date === today);
    
    if (todayIndex === -1) {
      summaries.push(liveToday);
    } else {
      // Merge live data with saved summary if it exists
      summaries[todayIndex] = { ...summaries[todayIndex], ...liveToday };
    }

    return summaries
      .filter(s => s.date >= reportDateFrom && s.date <= reportDateTo)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [dailySummaries, reportDateFrom, reportDateTo, todayFinance]);

  const historyFinance = useMemo(() => {
    const opdRecords = allOpdRecords.filter(p => p.date === opdHistoryDate);
    
    const opdCash = opdRecords.reduce((acc, curr) => acc + (Number(curr.cashAmount) || 0), 0);
    const opdPhonePe = opdRecords.reduce((acc, curr) => acc + (Number(curr.phonePeAmount) || 0), 0);
    const opdCredit = opdRecords.reduce((acc, curr) => acc + (Number(curr.creditAmount) || 0), 0);

    const creditPaymentsCash = allPaymentHistory.filter(r => {
      const rDate = r.createdAt?.seconds 
        ? getISTDateString(new Date(r.createdAt.seconds * 1000))
        : (r.createdAt instanceof Date ? getISTDateString(r.createdAt) : '');
      return rDate === opdHistoryDate && r.paymentMode === 'cash' && r.type !== 'OPD';
    }).reduce((acc, curr) => acc + (Number(curr.paidAmount) || 0), 0);

    const creditPaymentsPhonePe = allPaymentHistory.filter(r => {
      const rDate = r.createdAt?.seconds 
        ? getISTDateString(new Date(r.createdAt.seconds * 1000))
        : (r.createdAt instanceof Date ? getISTDateString(r.createdAt) : '');
      return rDate === opdHistoryDate && r.paymentMode === 'phonepe' && r.type !== 'OPD';
    }).reduce((acc, curr) => acc + (Number(curr.paidAmount) || 0), 0);

    return {
      cash: opdCash + creditPaymentsCash,
      phonePe: opdPhonePe + creditPaymentsPhonePe,
      credit: opdCredit,
      totalPaid: opdCash + opdPhonePe + creditPaymentsCash + creditPaymentsPhonePe,
      patientCount: opdRecords.length
    };
  }, [allOpdRecords, allPaymentHistory, opdHistoryDate]);

  const fetchOPDHistory = async (date: string) => {
    try {
      const q = query(
        collection(db, 'opd_queue'), 
        where('clinicId', '==', String(user.id)),
        where('date', '==', date)
      );
      const snap = await getDocs(q);
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setOpdHistory(data.sort((a: any, b: any) => b.token - a.token));
    } catch (err) {
      console.error("Error fetching OPD history:", err);
    }
  };

  useEffect(() => {
    if (showOpdHistory) {
      fetchOPDHistory(opdHistoryDate);
    }
  }, [showOpdHistory, opdHistoryDate]);



  const handleSupervisionAction = async (requestId: string, status: 'accepted' | 'rejected') => {
    try {
      await firebaseService.updateDocument('supervision_requests', requestId, { status });
      setConfirmModal({
        isOpen: true,
        title: "Success",
        message: `Request ${status} successfully!`,
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    } catch (err) {
      console.error("Error updating supervision request:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Failed to update request",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const handleMessageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageForm.content) return;
    try {
      let recipientName = "Unknown";
      let recipientRole = "hospital";

      if (messageForm.recipient_id === "admin") {
        recipientName = "Carebridge+ Admin";
        recipientRole = "admin";
      } else {
        const hospital = hospitals.find(h => String(h.id) === messageForm.recipient_id);
        if (hospital) {
          recipientName = hospital.name;
          recipientRole = "hospital";
        } else {
          const patient = patientUsers.find(p => String(p.id) === messageForm.recipient_id);
          if (patient) {
            recipientName = patient.name;
            recipientRole = "patient";
          }
        }
      }

      await firebaseService.addDocument('messages', {
        senderId: user.id,
        senderName: user.name,
        receiverId: messageForm.recipient_id,
        receiverName: recipientName,
        receiverRole: recipientRole,
        title: "Message from Clinic",
        content: messageForm.content,
        isRead: false
      });
      setConfirmModal({
        isOpen: true,
        title: "Success",
        message: "Message sent!",
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
      setMessageForm({ ...messageForm, content: "" });
    } catch (err) {
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Error sending message",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const filteredHospitals = useMemo(() => {
    return hospitals
      .map(h => {
        const details = hospitalDetails.find(d => String(d.userId) === String(h.id));
        if (details) {
          const { id, ...rest } = details;
          return { ...h, ...rest, hospitalDetailId: id };
        }
        return h;
      })
      .filter(h => {
        const city = String(h.city || "").toLowerCase().trim();
        const district = String((h as any).district || "").toLowerCase().trim();
        const address = String(h.address || "").toLowerCase().trim();
        const locFilter = String(filterLocation || "").toLowerCase().trim();
        
        const matchLoc = filterLocation === "all" || 
                         city.includes(locFilter) || 
                         district.includes(locFilter) ||
                         address.includes(locFilter);

        const deptStr = Array.isArray(h.departments) ? h.departments.join(', ') : String(h.departments || "");
        const matchDept = filterDept === "all" || deptStr.toLowerCase().includes(String(filterDept || "").toLowerCase().trim());
        
        return matchLoc && matchDept;
      })
      .sort((a, b) => {
        const weights: Record<string, number> = { premium: 3, priority: 2, standard: 1 };
        return (weights[b.tier] || 0) - (weights[a.tier] || 0);
      });
  }, [hospitals, hospitalDetails, filterLocation, filterDept]);

  const availableLocations = useMemo(() => {
    const locations = new Set<string>();
    hospitals.forEach(h => {
      const details = hospitalDetails.find(d => String(d.userId) === String(h.id));
      const city = details?.city || h.city;
      const district = details?.district || (h as any).district;
      
      if (city && typeof city === 'string') {
        const trimmed = city.trim();
        if (trimmed) {
          const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
          locations.add(capitalized);
        }
      }
      if (district && typeof district === 'string') {
        const trimmed = district.trim();
        if (trimmed) {
          const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
          locations.add(capitalized);
        }
      }
    });
    return Array.from(locations).sort();
  }, [hospitals, hospitalDetails]);

  const groupedCreditRecords = useMemo(() => {
    const groups: Record<string, any> = {};
    
    allCreditRecords.forEach(record => {
      const phone = record.patientPhone;
      if (!phone) return;
      
      if (!groups[phone]) {
        groups[phone] = {
          patientName: record.patientName,
          patientPhone: record.patientPhone,
          totalBalance: 0,
          records: []
        };
      }
      groups[phone].totalBalance += (record.balance || 0);
      groups[phone].records.push(record);
    });
    
    return Object.values(groups)
      .filter((g: any) => g.totalBalance > 0 && (g.patientName || "").toLowerCase().includes((creditSearch || "").toLowerCase()))
      .sort((a: any, b: any) => b.totalBalance - a.totalBalance);
  }, [allCreditRecords, creditSearch]);

  const groupedPaymentHistory = useMemo(() => {
    const groups: Record<string, any> = {};
    
    if (!Array.isArray(allPaymentHistory)) return [];

    allPaymentHistory.forEach(record => {
      const phone = String(record.patientPhone || "");
      if (!phone) return;
      
      if (!groups[phone]) {
        groups[phone] = {
          patientName: record.patientName || "Unknown Patient",
          patientPhone: phone,
          totalPaid: 0,
          history: []
        };
      }
      groups[phone].totalPaid += Number(record.paidAmount || 0);
      groups[phone].history.push(record);
    });
    
    return Object.values(groups)
      .filter((g: any) => (g.patientName || "").toLowerCase().includes((creditSearch || "").toLowerCase()))
      .sort((a: any, b: any) => b.totalPaid - a.totalPaid);
  }, [allPaymentHistory, creditSearch]);

  const todayTransactions = useMemo(() => {
    const visits = opdQueue.map(p => ({
      name: p.patientName,
      cash: Number(p.cashAmount) || 0,
      phonepe: Number(p.phonePeAmount) || 0,
      credit: Number(p.creditAmount) || 0,
      amount: Number(p.paymentAmount) || 0,
      mode: '', // Not used for OPD in the same way
      type: 'OPD'
    }));
    
    const creditPayments = allPaymentHistory.filter(r => {
      const rDate = r.createdAt?.seconds 
        ? getISTDateString(new Date(r.createdAt.seconds * 1000))
        : (r.createdAt instanceof Date ? getISTDateString(r.createdAt) : '');
      return rDate === getISTDateString() && r.type !== 'OPD';
    }).map(p => ({
      name: p.patientName,
      cash: 0,
      phonepe: 0,
      credit: 0,
      amount: Number(p.paidAmount) || 0,
      mode: p.paymentMode,
      type: 'Credit'
    }));
    
    return [...visits, ...creditPayments];
  }, [opdQueue, allPaymentHistory]);

  const allPatients = useMemo(() => {
    try {
      const patientsMap = new Map();
      
      // Process OPD records first (primary source of visits)
      allOpdRecords.forEach(p => {
        if (!p.patientPhone) return;
        
        const existing = patientsMap.get(p.patientPhone);
        const visitDate = p.date || "";
        
        if (!existing) {
          patientsMap.set(p.patientPhone, {
            name: p.patientName,
            phone: p.patientPhone,
            area: p.patientArea || "",
            age: p.patientAge || "",
            gender: p.patientGender || "",
            bp: p.bp || "",
            sugar: p.sugar || "",
            weight: p.weight || "",
            temp: p.temp || "",
            complaint: p.complaint || "",
            lastVisit: visitDate,
            visitCount: 1
          });
        } else {
          // Update with latest info if this record is newer
          const isNewer = !existing.lastVisit || visitDate >= existing.lastVisit;
          patientsMap.set(p.patientPhone, {
            ...existing,
            ...(isNewer ? {
              name: p.patientName,
              area: p.patientArea || existing.area,
              age: p.patientAge || existing.age,
              gender: p.patientGender || existing.gender,
              bp: p.bp || existing.bp,
              sugar: p.sugar || existing.sugar,
              weight: p.weight || existing.weight,
              temp: p.temp || existing.temp,
              complaint: p.complaint || existing.complaint,
              lastVisit: visitDate
            } : {}),
            visitCount: existing.visitCount + 1
          });
        }
      });
      
      // Process Credit records (to catch patients not in OPD queue or newer visits for payments)
      allCreditRecords.forEach(r => {
        if (!r.patientPhone) return;
        
        let visitDate = "";
        if (r.createdAt) {
          if (r.createdAt instanceof Date) {
            visitDate = getISTDateString(r.createdAt);
          } else if (r.createdAt.seconds) {
            visitDate = getISTDateString(new Date(r.createdAt.seconds * 1000));
          } else {
            visitDate = getISTDateString(new Date(r.createdAt));
          }
        }

        const existing = patientsMap.get(r.patientPhone);
        if (!existing) {
          patientsMap.set(r.patientPhone, {
            name: r.patientName,
            phone: r.patientPhone,
            area: r.patientArea || "",
            age: r.patientAge || "",
            gender: r.patientGender || "",
            bp: r.bp || "",
            sugar: r.sugar || "",
            weight: r.weight || "",
            temp: r.temp || "",
            complaint: r.complaint || "",
            lastVisit: visitDate,
            visitCount: 1
          });
        } else {
          const isNewer = !existing.lastVisit || visitDate > existing.lastVisit;
          if (isNewer) {
            patientsMap.set(r.patientPhone, {
              ...existing,
              name: r.patientName,
              area: r.patientArea || existing.area,
              age: r.patientAge || existing.age,
              gender: r.patientGender || existing.gender,
              bp: r.bp || existing.bp,
              sugar: r.sugar || existing.sugar,
              weight: r.weight || existing.weight,
              temp: r.temp || existing.temp,
              complaint: r.complaint || existing.complaint,
              lastVisit: visitDate
            });
          }
        }
      });
      
      return Array.from(patientsMap.values());
    } catch (err) {
      console.error("Error in allPatients memo:", err);
      return [];
    }
  }, [allOpdRecords, allCreditRecords]);

  const patientSuggestions = useMemo(() => {
    if (!patientSearchQuery.trim()) return [];
    const query = patientSearchQuery.toLowerCase();
    return allPatients.filter(p => 
      (p.name && p.name.toLowerCase().includes(query)) || 
      (p.phone && p.phone.includes(query))
    ).slice(0, 5);
  }, [allPatients, patientSearchQuery]);

  const filteredMarketingPatients = useMemo(() => {
    try {
      return allPatients.filter(p => {
        const matchesSearch = (p.name || "").toLowerCase().includes(marketingSearch.toLowerCase()) || 
                             (p.phone || "").includes(marketingSearch);
        
        let matchesFilter = true;
        if (marketingFilter === "bp") {
          // Simple check for BP > 140/90
          const systolic = parseInt((p.bp || "").split('/')[0]);
          matchesFilter = !isNaN(systolic) && systolic >= 140;
        } else if (marketingFilter === "sugar") {
          const sugarVal = parseInt(p.sugar || "");
          matchesFilter = !isNaN(sugarVal) && sugarVal >= 140;
        } else if (marketingFilter === "regular") {
          matchesFilter = (p.visitCount || 0) >= 2;
        }

        return matchesSearch && matchesFilter;
      });
    } catch (err) {
      console.error("Error in filteredMarketingPatients memo:", err);
      return [];
    }
  }, [allPatients, marketingSearch, marketingFilter]);

  const handleGeoCampaignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!geoCampaignForm.targetArea || !geoCampaignForm.message) return;
    
    const targetPatients = allPatients.filter(p => 
      (p.area || "").toLowerCase().includes(geoCampaignForm.targetArea.toLowerCase())
    );

    if (targetPatients.length === 0) {
      setConfirmModal({
        isOpen: true,
        title: "No Patients Found",
        message: `We couldn't find any patients in the area: "${geoCampaignForm.targetArea}". Please check the area name and try again.`,
        type: 'warning',
        onConfirm: () => {}
      });
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: "Launch Campaign?",
      message: `You are about to send this campaign message to ${targetPatients.length} patients in ${geoCampaignForm.targetArea}. This will open WhatsApp links for each patient.`,
      type: 'info',
      onConfirm: () => {
        try {
          targetPatients.forEach(patient => {
            const phone = (patient.phone || "").length === 10 ? `91${patient.phone}` : patient.phone;
            if (phone) {
              const url = `https://wa.me/${phone}?text=${encodeURIComponent(geoCampaignForm.message)}`;
              window.open(url, '_blank');
            }
          });
          setShowGeoCampaignModal(false);
        } catch (err) {
          console.error("Error sending campaign:", err);
        }
      }
    });
  };

  const handleReply = (msg: any) => {
    setMessageForm({
      recipient_id: String(msg.senderId || ""),
      recipient_role: msg.senderRole || "hospital",
      content: ""
    });
    const formElement = document.getElementById("message-form");
    if (formElement) formElement.scrollIntoView({ behavior: 'smooth' });
  };

  const handleAddDigitalCard = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (Firestore limit is 1MB per document)
    if (file.size > 800 * 1024) { // 800KB limit to be safe with base64 overhead
      setConfirmModal({
        isOpen: true,
        title: "Image Too Large",
        message: "Image is too large. Please select an image smaller than 800KB.",
        type: 'warning',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        await firebaseService.addDocument('digital_cards', {
          clinicId: String(user.id),
          imageUrl: reader.result as string,
          createdAt: new Date()
        });
        setConfirmModal({
          isOpen: true,
          title: "Success",
          message: "Digital Card added to gallery!",
          type: 'info',
          onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
        });
      } catch (err) {
        console.error("Error adding card:", err);
        setConfirmModal({
          isOpen: true,
          title: "Error",
          message: "Error adding card. The image might be too large for the database.",
          type: 'danger',
          onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddHealthTip = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file size (Firestore limit is 1MB per document)
    if (file.size > 800 * 1024) { // 800KB limit to be safe with base64 overhead
      setConfirmModal({
        isOpen: true,
        title: "Image Too Large",
        message: "Image is too large. Please select an image smaller than 800KB.",
        type: 'warning',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        await firebaseService.addDocument('health_tips', {
          clinicId: String(user.id),
          imageUrl: reader.result as string,
          createdAt: new Date()
        });
        setConfirmModal({
          isOpen: true,
          title: "Success",
          message: "Health Tip added to gallery!",
          type: 'info',
          onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
        });
      } catch (err) {
        console.error("Error adding tip:", err);
        setConfirmModal({
          isOpen: true,
          title: "Error",
          message: "Error adding tip. The image might be too large for the database.",
          type: 'danger',
          onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateDigitalCard = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 1400; // Vertical card for more details
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    const gradient = ctx.createLinearGradient(0, 0, 1000, 1400);
    gradient.addColorStop(0, cardEditor.bgColor1);
    gradient.addColorStop(1, cardEditor.bgColor2);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1000, 1400);

    // Header
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    
    // Clinic Name
    ctx.font = 'bold 80px Inter, sans-serif';
    ctx.fillText(cardEditor.clinicName || user.name || 'Clinic Name', 500, 150);
    
    // Dr Name
    ctx.font = 'bold 50px Inter, sans-serif';
    ctx.fillText(cardEditor.drName ? `Dr. ${cardEditor.drName}` : '', 500, 250);

    // Visiting Dr
    if (cardEditor.visitingDr) {
      ctx.font = '40px Inter, sans-serif';
      ctx.fillText(`Visiting: ${cardEditor.visitingDr}`, 500, 320);
    }

    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(100, 380);
    ctx.lineTo(900, 380);
    ctx.stroke();

    // Details Section
    ctx.textAlign = 'left';
    let y = 450;

    const drawDetail = (label: string, value: string) => {
      if (!value) return;
      ctx.font = 'bold 30px Inter, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillText(label.toUpperCase(), 150, y);
      y += 45;
      ctx.font = '40px Inter, sans-serif';
      ctx.fillStyle = 'white';
      ctx.fillText(value, 150, y);
      y += 80;
    };

    drawDetail('Date & Time', `${cardEditor.date} ${cardEditor.time}`);
    drawDetail('Address', cardEditor.address);
    drawDetail('Facilities', cardEditor.facilities);
    drawDetail('Special Offer', cardEditor.offer);
    drawDetail('Contact', cardEditor.contactNo);

    // Footer
    ctx.textAlign = 'center';
    ctx.font = 'italic 30px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillText('Generated by CareBridge+', 500, 1350);

    const imageUrl = canvas.toDataURL('image/jpeg', 0.8);
    try {
      await firebaseService.addDocument('digital_cards', {
        clinicId: String(user.id),
        imageUrl,
        createdAt: new Date()
      });
      setConfirmModal({
        isOpen: true,
        title: "Success",
        message: "Digital Card created and added to gallery!",
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
      setCardView('gallery');
    } catch (err) {
      console.error("Error creating card:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Error creating card. Please try again.",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const handleCreateHealthTip = async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 1000;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    const gradient = ctx.createLinearGradient(0, 0, 1000, 1000);
    gradient.addColorStop(0, tipEditor.bgColor1);
    gradient.addColorStop(1, tipEditor.bgColor2);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1000, 1000);

    // Content
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    
    // Title
    ctx.font = 'bold 80px Inter, sans-serif';
    ctx.fillText(tipEditor.title, 500, 200);
    
    // Divider
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(200, 250);
    ctx.lineTo(800, 250);
    ctx.stroke();

    // Body
    ctx.font = '45px Inter, sans-serif';
    const words = tipEditor.content.split(' ');
    let line = '';
    let y = 400;
    for (let n = 0; n < words.length; n++) {
      let testLine = line + words[n] + ' ';
      let metrics = ctx.measureText(testLine);
      let testWidth = metrics.width;
      if (testWidth > 800 && n > 0) {
        ctx.fillText(line, 500, y);
        line = words[n] + ' ';
        y += 70;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, 500, y);

    // Clinic Info
    ctx.font = 'bold 35px Inter, sans-serif';
    ctx.fillText(user.name || '', 500, 850);
    ctx.font = '30px Inter, sans-serif';
    ctx.fillText(clinicDetails?.contact_no || user.phone || '', 500, 900);

    const imageUrl = canvas.toDataURL('image/jpeg', 0.8);
    try {
      await firebaseService.addDocument('health_tips', {
        clinicId: String(user.id),
        imageUrl,
        createdAt: new Date()
      });
      setConfirmModal({
        isOpen: true,
        title: "Success",
        message: "Health Tip created and added to gallery!",
        type: 'info',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
      setTipView('gallery');
    } catch (err) {
      console.error("Error creating tip:", err);
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Error creating tip. Please try again.",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
    }
  };

  const sendMarketingContent = async (imageUrl: string, patientPhone: string = "", type: string) => {
    const msg = `नमस्कार,\n\nआमच्या क्लिनिककडून तुमच्यासाठी एक खास ${type === 'card' ? 'डिजिटल कार्ड' : 'आरोग्य टीप'} पाठवत आहोत.\n\n- ${user.name}`;
    
    try {
      // Convert base64 to File object for sharing
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const file = new File([blob], `${type}.jpg`, { type: 'image/jpeg' });

      // 1. Try Web Share API (Best for Mobile - sends actual image)
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: type === 'card' ? 'Digital Card' : 'Health Tip',
            text: msg
          });
          return;
        } catch (err) {
          // If user cancelled, stop. Otherwise fallback.
          if ((err as Error).name === 'AbortError') return;
          console.error("Share API failed:", err);
        }
      }

      // 2. Fallback for Desktop/Unsupported browsers
      // Trigger download so user has the file to attach
      const link = document.createElement('a');
      link.href = imageUrl;
      link.download = `${type}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Open WhatsApp with the text
      const encoded = encodeURIComponent(msg + "\n\n(टीप: कृपया डाऊनलोड केलेली इमेज सोबत जोडा)");
      const phone = patientPhone ? (patientPhone.length === 10 ? `91${patientPhone}` : patientPhone) : "";
      window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
    } catch (err) {
      console.error("Error in sendMarketingContent:", err);
      // Last resort fallback
      const encoded = encodeURIComponent(msg);
      const phone = patientPhone ? (patientPhone.length === 10 ? `91${patientPhone}` : patientPhone) : "";
      window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank');
    }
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
      setConfirmModal({
        isOpen: true,
        title: "Error",
        message: "Failed to delete message. Please try again.",
        type: 'danger',
        onConfirm: () => setConfirmModal(prev => ({ ...prev, isOpen: false }))
      });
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

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 lg:relative lg:translate-x-0 z-50 w-64 transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} ${darkMode ? 'bg-[#001219] border-r border-white/10' : 'bg-white border-r border-gray-100'} overflow-y-auto no-scrollbar`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex flex-col items-center mb-8 shrink-0">
            <div className="w-24 h-24 rounded-full bg-[#ee9b00] flex items-center justify-center mb-3 shadow-lg border-4 border-white overflow-hidden">
              <UserMd size={48} className="text-white" />
            </div>
            <h2 className="text-white font-bold text-center text-sm bg-[#ee9b00] px-3 py-1 rounded-full shadow-sm">
              Dr. {clinicDetails?.doctor_name || user.name}
            </h2>
            <p className={`text-[10px] font-bold uppercase tracking-widest mt-2 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              {user.name}
            </p>
          </div>

          <nav className="space-y-1 flex-1 overflow-y-auto no-scrollbar pr-1">
            {[
              { id: "dashboard", icon: LayoutDashboard, label: "Dashboard" },
              { id: "find", icon: Search, label: "Search Hospital" },
              { id: "referrals", icon: History, label: "Referral history" },
              { id: "discharge", icon: LogOut, label: "Discharge" },
              { id: "online_apt", icon: Globe, label: "Online Appointment", badge: appointments.filter(a => a.status === 'pending').length },
              { id: "opd", icon: Activity, label: "OPD Queue" },
              { id: "apt_history", icon: Calendar, label: "Appointment History" },
              { id: "opd_report", icon: BarChart3, label: "Opd report" },
              { id: "credit", icon: Wallet, label: "Credit" },
              { id: "marketing", icon: TrendingUp, label: "Marketing" },
              { id: "patient_analysis", icon: FileSearch, label: "Patient Analysis" },
              { id: "inbox", icon: Inbox, label: "Inbox" },
              { id: "profile", icon: UserMd, label: "Profile" },
            ].map((item: any) => (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); setIsSidebarOpen(false); }}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-bold text-sm transition-all ${
                  activeTab === item.id 
                    ? "bg-linear-to-r from-[#005f73] to-[#0a9396] text-white shadow-md" 
                    : `${darkMode ? 'text-gray-400 hover:bg-white/5' : 'text-gray-500 hover:bg-gray-50'}`
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon size={18} />
                  {item.label}
                </div>
                {item.badge > 0 && (
                  <span className="bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
            <button
              onClick={onLogout}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all mt-4 ${darkMode ? 'text-red-400 hover:bg-red-400/10' : 'text-red-500 hover:bg-red-50'}`}
            >
              <LogOut size={18} />
              Log out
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
                Welcome to Carebridge+
              </p>
            </div>
          </div>

          {/* Middle Section for Mobile & Desktop */}
          <div className="flex flex-col items-center justify-center flex-1 text-center px-1">
            <p className="text-[9px] lg:text-xs font-black uppercase tracking-widest text-white/90">
              Helpline: <span className="text-[#ee9b00]">9022066914</span>
            </p>
            <p className="text-[8px] lg:text-[10px] font-bold text-white/70">
              {formatISTDate(currentTime)} | {formatISTTime(currentTime)}
            </p>
          </div>

          <div className="flex items-center gap-1 lg:gap-2 shrink-0">
            <div className="flex items-center gap-1 lg:gap-2">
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
          { id: "dashboard", icon: Home, label: "Home" },
          { id: "find", icon: Search, label: "Search" },
          { id: "opd", icon: Activity, label: "OPD Queue" },
          { id: "menu", icon: Menu, label: "Menu" },
          { id: "profile", icon: UserMd, label: "Profile" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => {
              if (item.id === "menu") {
                setIsSidebarOpen(true);
              } else {
                setActiveTab(item.id);
              }
            }}
            className={`flex flex-col items-center gap-1 transition-all ${
              (activeTab === item.id || (item.id === "menu" && isSidebarOpen)) ? "text-[#0a9396]" : "text-gray-400"
            }`}
          >
            <motion.div
              whileTap={{ scale: 0.8 }}
              animate={(activeTab === item.id || (item.id === "menu" && isSidebarOpen)) ? { y: -4 } : { y: 0 }}
            >
              <item.icon size={22} />
            </motion.div>
            <span className="text-[10px] font-bold">{item.label}</span>
          </button>
        ))}
      </nav>

      <main className={`flex-1 min-w-0 pt-24 px-4 lg:px-8 transition-colors duration-300 ${darkMode ? 'bg-[#001219]' : 'bg-[#F5F7FA]'}`}>
        <AnimatePresence mode="wait">
          {activeTab === "dashboard" && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 pb-10"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { id: "opd", label: "Booking Requests", value: opdQueue.filter(p => p.status === 'requested').length, icon: CalendarDays, color: "text-amber-600", bg: "bg-amber-50" },
                  { id: "opd", label: "Active Queue", value: opdQueue.filter(p => p.status !== 'requested').length, icon: Activity, color: "text-blue-600", bg: "bg-blue-50" },
                  { id: "referrals", label: "Pending Referrals", value: referrals.filter(r => r.status === 'pending').length, icon: History, color: "text-orange-600", bg: "bg-orange-50" },
                  { id: "credit", label: "Total Credit", value: `₹${creditRecords.reduce((acc, curr) => acc + (curr.balance || 0), 0)}`, icon: Wallet, color: "text-teal-600", bg: "bg-teal-50" },
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setActiveTab(stat.id);
                      if (stat.id === 'opd') {
                        if (stat.label === "Booking Requests") setOpdFilter('requested');
                        else if (stat.label === "Active Queue") setOpdFilter('all');
                      }
                    }}
                    className={`p-6 rounded-3xl shadow-sm border transition-all duration-300 cursor-pointer ${darkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-gray-100 hover:shadow-md'}`}
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>{stat.label}</p>
                        <h3 className="text-2xl font-black">{stat.value}</h3>
                      </div>
                      <div className={`p-3 rounded-2xl ${stat.bg} ${stat.color}`}>
                        <stat.icon size={24} />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className={`p-6 rounded-3xl shadow-sm border transition-colors duration-300 ${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'}`}>
                  <h3 className="text-lg font-extrabold mb-4 flex items-center gap-2">
                    <TrendingUp className="text-[#0a9396]" /> OPD Trends
                  </h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={opdTrendData}>
                        <defs>
                          <linearGradient id="colorOpd" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0a9396" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#0a9396" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={darkMode ? "#ffffff10" : "#f0f0f0"} />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold'}} />
                        <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold'}} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Area type="monotone" dataKey="count" stroke="#0a9396" strokeWidth={3} fillOpacity={1} fill="url(#colorOpd)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className={`p-6 rounded-3xl shadow-sm border transition-colors duration-300 ${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'}`}>
                  <h3 className="text-lg font-extrabold mb-4 flex items-center gap-2">
                    <Activity className="text-[#ee9b00]" /> Recent Activity
                  </h3>
                  <div className="space-y-4">
                    {referrals.slice(0, 5).map((ref, idx) => (
                      <div key={idx} className={`flex items-center gap-4 p-3 rounded-2xl ${darkMode ? 'bg-white/5' : 'bg-gray-50'}`}>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                          ref.status === 'pending' ? 'bg-orange-400' : ref.status === 'accepted' ? 'bg-green-400' : 'bg-blue-400'
                        }`}>
                          {ref.patientName[0]}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold">{ref.patientName}</p>
                          <p className="text-[10px] text-gray-500">Referred to {ref.hospitalName}</p>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${
                          ref.status === 'pending' ? 'bg-orange-100 text-orange-600' : 'bg-green-100 text-green-600'
                        }`}>
                          {ref.status.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "discharge" && (
            <motion.div
              key="discharge"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className={`p-8 rounded-3xl shadow-sm border text-center ${darkMode ? 'bg-white/5 border-white/10' : 'bg-white border-gray-100'}`}>
                <div className="w-20 h-20 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                  <LogOut size={40} />
                </div>
                <h2 className="text-2xl font-black mb-2">Discharge Management</h2>
                <p className="text-gray-500 font-medium max-w-md mx-auto">
                  Manage patient discharges and follow-up instructions here. This feature is coming soon.
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === "find" && (
            <motion.div
              key="find"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Filters */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-extrabold text-gray-400 uppercase mb-1 block">Location</label>
                  <select 
                    value={filterLocation}
                    onChange={(e) => setFilterLocation(e.target.value)}
                    className="w-full bg-gray-50 border-none rounded-xl px-3 py-2 text-sm font-bold text-[#005f73] outline-hidden"
                  >
                    <option value="all">All Districts</option>
                    {availableLocations.map(loc => (
                      <option key={loc} value={loc.toLowerCase()}>{loc}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-extrabold text-gray-400 uppercase mb-1 block">Department</label>
                  <select 
                    value={filterDept}
                    onChange={(e) => setFilterDept(e.target.value)}
                    className="w-full bg-gray-50 border-none rounded-xl px-3 py-2 text-sm font-bold text-[#005f73] outline-hidden"
                  >
                    <option value="all">All Departments</option>
                    <option value="oncology">Oncology</option>
                    <option value="cardiology">Cardiology</option>
                    <option value="orthopedics">Orthopedics</option>
                    <option value="neurology">Neurology</option>
                    <option value="gastroenterology">Gastroenterology</option>
                    <option value="nephrology">Nephrology</option>
                    <option value="urology">Urology</option>
                    <option value="pediatrics">Pediatrics</option>
                    <option value="gynecology">Gynecology</option>
                    <option value="dermatology">Dermatology</option>
                    <option value="ophthalmology">Ophthalmology</option>
                    <option value="ent">ENT</option>
                    <option value="radiology">Radiology</option>
                    <option value="physiotherapy">Physiotherapy</option>
                    <option value="general_surgery">General Surgery</option>
                  </select>
                </div>
              </div>

              {/* Hospital List */}
              <div className="space-y-4">
                {filteredHospitals.map((hosp, index) => (
                  <div key={`${hosp.id}-${index}`} className="bg-white/95 backdrop-blur-md p-5 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="text-xl font-extrabold text-gray-900 leading-tight">{hosp.name}</h3>
                        <div className="space-y-1.5 mt-2">
                          <p className="text-gray-800 text-sm font-black flex items-center gap-1.5">
                            <MapPin size={14} className="text-red-600" />
                            {hosp.city}
                          </p>
                          {hosp.address && (
                            <p className="text-gray-700 text-xs font-extrabold leading-relaxed">
                              {hosp.address}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-sm ${
                        hosp.tier === 'premium' ? "bg-linear-to-r from-[#005f73] to-[#023e8a] text-white" :
                        hosp.tier === 'priority' ? "bg-linear-to-r from-[#0a9396] to-[#0077b6] text-white" :
                        "bg-linear-to-r from-[#ee9b00] to-[#ca6702] text-white"
                      }`}>
                        {hosp.tier === 'premium' && <Crown size={10} />}
                        {hosp.tier === 'priority' && <Star size={10} />}
                        {hosp.tier === 'standard' && <CheckCircle size={10} />}
                        {String(hosp.tier || "standard").toUpperCase()}
                      </span>
                    </div>

                    <div className="mb-4">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase mb-1.5">Running Schemes:</p>
                      <div className="flex flex-wrap gap-2">
                        {String(hosp.schemes || "").split(',').filter(Boolean).map((s: string, idx: number) => (
                          <span key={`${s}-${idx}`} className="bg-[#e0f2f1] text-[#0a9396] text-[10px] font-extrabold px-3 py-1 rounded-full border border-[#b2dfdb]">
                            {s.trim()}
                          </span>
                        ))}
                        {!hosp.schemes && <span className="text-gray-500 text-[10px] font-bold italic">No active schemes</span>}
                      </div>
                    </div>

                    <p className="text-gray-900 text-xs font-black flex items-center gap-2.5 mb-6 bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                      <Stethoscope size={18} className="text-[#005f73]" />
                      {hosp.departments}
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => { setSelectedHospital(hosp); setShowProfileModal(true); }}
                        className="border border-[#005f73] text-[#005f73] py-2 rounded-xl font-bold text-xs hover:bg-[#005f73] hover:text-white transition-all flex items-center justify-center gap-2"
                      >
                        <Hospital size={14} /> Profile
                      </button>
                      <a 
                        href={`tel:${hosp.helpline}`}
                        className="border border-green-600 text-green-600 py-2 rounded-xl font-bold text-xs hover:bg-green-600 hover:text-white transition-all flex items-center justify-center gap-2"
                      >
                        <Phone size={14} /> Call
                      </a>
                      <button 
                        onClick={() => { setSelectedHospital(hosp); setShowReferralModal(true); }}
                        className="col-span-2 bg-[#005f73] text-white py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-[#005f73]/20 flex items-center justify-center gap-2"
                      >
                        <Share2 size={16} /> Refer Patient
                      </button>
                    </div>
                  </div>
                ))}
              </div>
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
              <div className="flex gap-2 mb-4">
                <button 
                  onClick={() => setReferralView("active")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    referralView === "active" ? "bg-[#0a9396] text-white shadow-md" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  Active Referrals
                </button>
                <button 
                  onClick={() => setReferralView("history")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    referralView === "history" ? "bg-[#0a9396] text-white shadow-md" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  History
                </button>
                <button 
                  onClick={() => setReferralView("discharged")}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    referralView === "discharged" ? "bg-blue-600 text-white shadow-md" : "bg-gray-100 text-gray-500"
                  }`}
                >
                  Discharge History
                </button>
              </div>

              {(referralView === "history" || referralView === "discharged") && (
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-4 mb-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input 
                      type="text" 
                      placeholder="Search by Patient, Hospital or Status..." 
                      value={historySearch}
                      onChange={(e) => setHistorySearch(e.target.value)}
                      className="bg-gray-50 border-none rounded-xl px-4 py-2 text-sm font-bold outline-hidden" 
                    />
                    <input 
                      type="date" 
                      value={historyDateFrom}
                      onChange={(e) => setHistoryDateFrom(e.target.value)}
                      className="bg-gray-50 border-none rounded-xl px-4 py-2 text-sm font-bold outline-hidden" 
                    />
                    <input 
                      type="date" 
                      value={historyDateTo}
                      onChange={(e) => setHistoryDateTo(e.target.value)}
                      className="bg-gray-50 border-none rounded-xl px-4 py-2 text-sm font-bold outline-hidden" 
                    />
                  </div>
                </div>
              )}

              {referrals
                .filter(ref => {
                  if (referralView === "active") return ref.status === 'pending';
                  if (referralView === "history") return ref.status === 'admitted';
                  if (referralView === "discharged") return ref.status === 'discharged';
                  return true;
                })
                .filter(ref => {
                  if (referralView === "active") return true;
                  const searchMatch = !historySearch || 
                    (String(ref.patientName || "")).toLowerCase().includes(String(historySearch || "").toLowerCase()) ||
                    (String(ref.hospitalName || "")).toLowerCase().includes(String(historySearch || "").toLowerCase()) ||
                    (String(ref.status || "")).toLowerCase().includes(String(historySearch || "").toLowerCase());
                  
                  const createdAt = ref.createdAt?.toDate ? ref.createdAt.toDate() : new Date(ref.createdAt || 0);
                  const dischargedAt = ref.dischargedAt?.toDate ? ref.dischargedAt.toDate() : (ref.dischargedAt ? new Date(ref.dischargedAt) : null);
                  
                  const fromMatch = !historyDateFrom || createdAt >= new Date(historyDateFrom) || (dischargedAt && dischargedAt >= new Date(historyDateFrom));
                  const toMatch = !historyDateTo || createdAt <= new Date(historyDateTo + "T23:59:59") || (dischargedAt && dischargedAt <= new Date(historyDateTo + "T23:59:59"));
                  
                  return searchMatch && fromMatch && toMatch;
                })
                .map((ref, index) => (
                  <div key={`${ref.id}-${index}`} className={`bg-white p-4 rounded-2xl shadow-sm border-l-4 ${
                    ref.status === 'admitted' ? "border-green-500" : 
                    ref.status === 'discharged' ? "border-blue-500" :
                    "border-yellow-500"
                  }`}>
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex gap-3">
                        <div className="relative group">
                          <img 
                            src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${ref.patientName}&backgroundColor=${ref.patientGender === 'F' ? 'ffc0cb' : 'b6e3f4'}`} 
                            alt="Patient" 
                            className="w-12 h-12 rounded-full border border-gray-100 bg-white shadow-xs holographic-avatar"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow-xs border border-gray-100 text-[8px]">
                            {ref.patientGender === 'F' ? "♀️" : "♂️"}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-extrabold text-gray-900">{ref.patientName} <span className="text-gray-400 font-medium text-sm">({ref.patientAge}Y, {ref.patientGender || 'M'})</span></h4>
                            {ref.patientPhone && (
                              <a 
                                href={`tel:${ref.patientPhone}`}
                                className="p-1.5 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-all"
                                title={`Call ${ref.patientName}`}
                              >
                                <Phone size={12} />
                              </a>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <p className="text-gray-500 text-xs">{ref.diagnosis} ({ref.department})</p>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              ref.patientCondition === 'Emergency' 
                                ? 'text-red-600 font-black bg-red-50' 
                                : 'text-green-600 bg-green-50'
                            }`}>
                              {ref.patientCondition || 'Stable'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                        ref.status === 'admitted' ? "bg-green-100 text-green-600" : 
                        ref.status === 'discharged' ? "bg-blue-100 text-blue-600" :
                        "bg-yellow-100 text-yellow-600"
                      }`}>
                        {ref.status}
                      </span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-50 flex justify-between items-end">
                      <div>
                        <p className="text-red-500 text-[10px] font-bold flex items-center gap-1">
                          <Calendar size={12} /> <span className="text-gray-400 uppercase">Referral:</span> {formatISTDate(ref.createdAt || ref.created_at)}
                        </p>
                        <p className="text-[#005f73] text-[10px] font-bold flex items-center gap-1 mt-1">
                          <Hospital size={12} /> {ref.hospitalName} ({ref.hospitalCity})
                        </p>
                        <div className="flex flex-wrap gap-3 mt-2">
                          {ref.admittedAt && (
                            <p className="text-green-600 text-[10px] font-bold flex items-center gap-1">
                              <Clock size={12} /> <span className="text-gray-400 uppercase">Admission:</span> {formatISTDate(ref.admittedAt)}
                            </p>
                          )}
                          {ref.dischargedAt && (
                            <p className="text-blue-600 text-[10px] font-bold flex items-center gap-1">
                              <LogOut size={12} /> <span className="text-gray-400 uppercase">Discharge:</span> {formatISTDate(ref.dischargedAt)}
                            </p>
                          )}
                        </div>
                        {ref.doctorName && ref.doctorName !== "any" && (
                          <p className="text-[#00796b] text-[10px] font-bold flex items-center gap-1 mt-1">
                            <UserMd size={12} /> Dr. {ref.doctorName}
                          </p>
                        )}
                        {ref.dischargeSummary && (
                          <div className="mt-3 bg-blue-50 p-3 rounded-xl border border-blue-100">
                            <p className="text-[10px] font-extrabold text-blue-400 uppercase mb-1 flex items-center gap-1">
                              <FileText size={10} /> Discharge Summary (6)
                            </p>
                            <p className="text-[11px] font-bold text-blue-700 leading-relaxed italic">
                              "{ref.dischargeSummary}"
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              
              {referrals.filter(ref => {
                if (referralView === "active") return ref.status === 'pending';
                if (referralView === "history") return ref.status === 'admitted';
                if (referralView === "discharged") return ref.status === 'discharged';
                return true;
              }).length === 0 && (
                <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">
                  <p className="text-gray-400 font-bold">No referrals found.</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "profile" && (
            <motion.div
              key="profile"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 0.999, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="pb-20"
            >
              {/* Sticky Header for Save/Edit */}
              <div className="sticky top-24 z-30 mb-8 flex items-center justify-between bg-white/60 backdrop-blur-xl p-4 rounded-2xl border border-white/40 shadow-sm">
                <div>
                  <h2 className="text-2xl font-black text-gray-900">Clinic Profile</h2>
                  <p className="text-xs font-bold text-gray-500">Manage your public presence and clinic details</p>
                </div>
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setIsEditingProfile(!isEditingProfile)}
                    className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 ${
                      isEditingProfile 
                        ? "bg-gray-100 text-gray-600 hover:bg-gray-200" 
                        : "bg-[#1E88E5]/10 text-[#1E88E5] hover:bg-[#1E88E5]/20"
                    }`}
                  >
                    {isEditingProfile ? <X size={18} /> : <PenBox size={18} />}
                    {isEditingProfile ? "Cancel" : "Edit Profile"}
                  </button>
                  {isEditingProfile && (
                    <button 
                      onClick={handleProfileSave}
                      className="px-8 py-2.5 bg-[#1E88E5] text-white rounded-xl font-black text-sm shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all flex items-center gap-2"
                    >
                      <Save size={18} /> Save Changes
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-10 gap-8">
                {/* Left Section (70%) */}
                <div className="lg:col-span-7 space-y-8">
                  
                  {/* 1. Profile Header Card */}
                  <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden relative">
                    {/* Banner */}
                    <div className="h-48 bg-linear-to-r from-[#1E88E5] to-[#42A5F5] relative">
                      <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
                      <button className="absolute top-4 right-4 p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-all">
                        <Camera size={18} />
                      </button>
                    </div>
                    
                    {/* Profile Info */}
                    <div className="px-8 pb-8 relative">
                      <div className="flex flex-col md:flex-row md:items-end gap-6 -mt-16">
                        <div className="relative group">
                          <div className="w-32 h-32 rounded-full border-4 border-white shadow-xl overflow-hidden bg-gray-50">
                            <img 
                              src={`https://api.dicebear.com/7.x/initials/svg?seed=${profileForm.name || 'Clinic'}&backgroundColor=1E88E5`} 
                              alt="Clinic Logo" 
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <button className="absolute bottom-0 right-0 p-2 bg-[#1E88E5] text-white rounded-full shadow-lg border-2 border-white hover:scale-110 transition-all">
                            <Camera size={14} />
                          </button>
                        </div>
                        
                        <div className="flex-1 mb-2">
                          <div className="flex items-center gap-3">
                            <h1 className="text-3xl font-black text-gray-900">{profileForm.name || clinicDetails?.name || "Carebridge Clinic"}</h1>
                            <div className="flex items-center gap-1 px-2 py-1 bg-green-50 text-green-600 rounded-lg text-[10px] font-black uppercase tracking-wider">
                              <ShieldCheck size={12} /> Verified
                            </div>
                          </div>
                          <p className="text-lg font-bold text-gray-500 mt-1">
                            {profileForm.doctor_name || clinicDetails?.doctor_name || "Dr. John Doe"} • 
                            <span className="text-[#1E88E5] ml-1">{profileForm.specialization || "General Physician"}</span>
                          </p>
                          <div className="flex items-center gap-4 mt-3">
                            <div className="flex items-center gap-1">
                              <Star size={16} className="text-yellow-400 fill-yellow-400" />
                              <span className="text-sm font-black text-gray-900">4.8</span>
                              <span className="text-xs font-bold text-gray-400">(120+ Reviews)</span>
                            </div>
                            <div className="w-1 h-1 bg-gray-300 rounded-full"></div>
                            <div className="flex items-center gap-1 text-gray-500">
                              <MapPin size={14} />
                              <span className="text-xs font-bold">{profileForm.category || "General Clinic"}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. Clinic Details Card */}
                  <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 p-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-blue-50 text-[#1E88E5] rounded-xl flex items-center justify-center">
                        <Building size={20} />
                      </div>
                      <h3 className="text-xl font-black text-gray-900">Clinic Information</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Clinic Name */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Clinic Name</label>
                        <div className="relative group">
                          <Building className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            disabled={!isEditingProfile}
                            type="text" 
                            value={profileForm.name}
                            onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                            className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="Enter clinic name"
                          />
                        </div>
                      </div>

                      {/* Doctor Name */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Primary Doctor</label>
                        <div className="relative group">
                          <UserMd className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            disabled={!isEditingProfile}
                            type="text" 
                            value={profileForm.doctor_name}
                            onChange={(e) => setProfileForm({ ...profileForm, doctor_name: e.target.value })}
                            className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="Dr. Name"
                          />
                        </div>
                      </div>

                      {/* Specialization */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Specialization</label>
                        <div className="relative group">
                          <Stethoscope className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            disabled={!isEditingProfile}
                            type="text" 
                            value={profileForm.specialization}
                            onChange={(e) => setProfileForm({ ...profileForm, specialization: e.target.value })}
                            className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="e.g. Cardiologist"
                          />
                        </div>
                      </div>

                      {/* Department */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Department</label>
                        <div className="relative group">
                          <Activity className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <select 
                            disabled={!isEditingProfile}
                            value={profileForm.department}
                            onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                            className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70 appearance-none"
                          >
                            <option value="">Select Department</option>
                            <option value="Cardiology">Cardiology</option>
                            <option value="Dental">Dental</option>
                            <option value="Dermatology">Dermatology</option>
                            <option value="General Medicine">General Medicine</option>
                            <option value="Gynecology">Gynecology</option>
                            <option value="Orthopedics">Orthopedics</option>
                            <option value="Pediatrics">Pediatrics</option>
                          </select>
                        </div>
                      </div>

                      {/* Category */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Clinic Category</label>
                        <div className="relative group">
                          <Award className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <select 
                            disabled={!isEditingProfile}
                            value={profileForm.category}
                            onChange={(e) => setProfileForm({ ...profileForm, category: e.target.value })}
                            className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70 appearance-none"
                          >
                            <option value="General Clinic">General Clinic</option>
                            <option value="Specialty Center">Specialty Center</option>
                            <option value="Diagnostic Center">Diagnostic Center</option>
                            <option value="Polyclinic">Polyclinic</option>
                          </select>
                        </div>
                      </div>

                      {/* Reg Number */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Registration Number</label>
                        <div className="relative group">
                          <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            disabled={!isEditingProfile}
                            type="text" 
                            value={profileForm.reg_no}
                            onChange={(e) => setProfileForm({ ...profileForm, reg_no: e.target.value })}
                            className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="e.g. REG-12345"
                          />
                        </div>
                      </div>

                      {/* Contact Number */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Contact Number</label>
                        <div className="relative group">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            disabled={!isEditingProfile}
                            type="text" 
                            value={profileForm.contact_no}
                            onChange={(e) => setProfileForm({ ...profileForm, contact_no: e.target.value })}
                            className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="e.g. +91 9876543210"
                          />
                        </div>
                      </div>

                      {/* Website */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Website</label>
                        <div className="relative group">
                          <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                          <input 
                            disabled={!isEditingProfile}
                            type="url" 
                            value={profileForm.website}
                            onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                            className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-3.5 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70"
                            placeholder="https://clinic.com"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Address */}
                    <div className="mt-6 space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Full Address</label>
                      <div className="relative group">
                        <MapPin className="absolute left-4 top-6 text-gray-400 group-focus-within:text-[#1E88E5] transition-colors" size={18} />
                        <textarea 
                          disabled={!isEditingProfile}
                          rows={3}
                          value={profileForm.address}
                          onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                          className="w-full bg-gray-50 border-2 border-transparent rounded-2xl pl-12 pr-4 py-4 text-sm font-bold outline-hidden focus:border-[#1E88E5]/20 focus:bg-white focus:ring-4 focus:ring-[#1E88E5]/5 transition-all disabled:opacity-70 resize-none"
                          placeholder="Enter full clinic address"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 3. Clinic Hours */}
                  <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 p-8">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-orange-50 text-orange-600 rounded-xl flex items-center justify-center">
                          <Clock size={20} />
                        </div>
                        <h3 className="text-xl font-black text-gray-900">Clinic Hours</h3>
                      </div>
                    </div>

                    <div className="space-y-3">
                      {Object.entries(profileForm.hours).map(([day, data]) => (
                        <div key={day} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-transparent hover:border-gray-200 transition-all">
                          <div className="flex items-center gap-4">
                            <div className="w-24">
                              <span className="text-sm font-black text-gray-700">{day}</span>
                            </div>
                            {isEditingProfile ? (
                              <div className="flex items-center gap-2">
                                <input 
                                  type="time" 
                                  value={data.open}
                                  onChange={(e) => setProfileForm({
                                    ...profileForm,
                                    hours: { ...profileForm.hours, [day]: { ...data, open: e.target.value } }
                                  })}
                                  className="bg-white border-none rounded-lg px-2 py-1 text-xs font-bold outline-hidden focus:ring-2 focus:ring-orange-500/20"
                                />
                                <span className="text-gray-400 font-bold">to</span>
                                <input 
                                  type="time" 
                                  value={data.close}
                                  onChange={(e) => setProfileForm({
                                    ...profileForm,
                                    hours: { ...profileForm.hours, [day]: { ...data, close: e.target.value } }
                                  })}
                                  className="bg-white border-none rounded-lg px-2 py-1 text-xs font-bold outline-hidden focus:ring-2 focus:ring-orange-500/20"
                                />
                              </div>
                            ) : (
                              <span className={`text-sm font-bold ${data.closed ? 'text-gray-400' : 'text-gray-600'}`}>
                                {data.closed ? 'Closed' : `${data.open} - ${data.close}`}
                              </span>
                            )}
                          </div>
                          
                          <button 
                            disabled={!isEditingProfile}
                            onClick={() => setProfileForm({
                              ...profileForm,
                              hours: { ...profileForm.hours, [day]: { ...data, closed: !data.closed } }
                            })}
                            className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                              data.closed 
                                ? "bg-red-50 text-red-600" 
                                : "bg-green-50 text-green-600"
                            }`}
                          >
                            {data.closed ? 'Closed' : 'Open'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4. Facilities Section */}
                  <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 p-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-green-50 text-green-600 rounded-xl flex items-center justify-center">
                        <CheckSquare size={20} />
                      </div>
                      <h3 className="text-xl font-black text-gray-900">Facilities & Services</h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {["OPD", "Diagnostic Lab", "Pharmacy", "X-ray", "ICU", "Emergency"].map((facility) => (
                        <button
                          key={facility}
                          disabled={!isEditingProfile}
                          onClick={() => {
                            const newFacilities = profileForm.facilities.includes(facility)
                              ? profileForm.facilities.filter(f => f !== facility)
                              : [...profileForm.facilities, facility];
                            setProfileForm({ ...profileForm, facilities: newFacilities });
                          }}
                          className={`p-4 rounded-2xl border-2 transition-all flex items-center gap-3 ${
                            profileForm.facilities.includes(facility)
                              ? "bg-green-50 border-green-500 text-green-700"
                              : "bg-gray-50 border-transparent text-gray-500 hover:border-gray-200"
                          }`}
                        >
                          {profileForm.facilities.includes(facility) ? <CheckSquare size={18} /> : <Square size={18} />}
                          <span className="text-sm font-bold">{facility}</span>
                        </button>
                      ))}
                    </div>

                    {/* Visiting Doctors */}
                    <div className="mt-10 pt-10 border-t border-gray-100">
                      <div className="flex items-center justify-between mb-6">
                        <h4 className="text-sm font-black text-gray-400 uppercase tracking-widest">Visiting Doctors</h4>
                        {isEditingProfile && (
                          <button 
                            onClick={() => setProfileForm({
                              ...profileForm,
                              visiting_doctors: [...profileForm.visiting_doctors, { name: "", qualification: "", department: "", time: "" }]
                            })}
                            className="text-[#1E88E5] text-xs font-black flex items-center gap-1 hover:underline"
                          >
                            <Plus size={14} /> Add Doctor
                          </button>
                        )}
                      </div>

                      <div className="space-y-4">
                        {profileForm.visiting_doctors.map((doc, idx) => (
                          <div key={idx} className="p-5 bg-gray-50 rounded-2xl border border-gray-100 relative group">
                            {isEditingProfile && (
                              <button 
                                onClick={() => {
                                  const newDocs = profileForm.visiting_doctors.filter((_, i) => i !== idx);
                                  setProfileForm({ ...profileForm, visiting_doctors: newDocs });
                                }}
                                className="absolute top-4 right-4 text-red-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-all"
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-1">
                                <label className="text-[9px] font-black text-gray-400 uppercase">Doctor Name</label>
                                <input 
                                  disabled={!isEditingProfile}
                                  type="text" 
                                  value={doc.name}
                                  onChange={(e) => {
                                    const newDocs = [...profileForm.visiting_doctors];
                                    newDocs[idx].name = e.target.value;
                                    setProfileForm({ ...profileForm, visiting_doctors: newDocs });
                                  }}
                                  className="w-full bg-white border-none rounded-xl px-3 py-2 text-xs font-bold outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                  placeholder="Dr. Name"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-black text-gray-400 uppercase">Qualification</label>
                                <input 
                                  disabled={!isEditingProfile}
                                  type="text" 
                                  value={doc.qualification}
                                  onChange={(e) => {
                                    const newDocs = [...profileForm.visiting_doctors];
                                    newDocs[idx].qualification = e.target.value;
                                    setProfileForm({ ...profileForm, visiting_doctors: newDocs });
                                  }}
                                  className="w-full bg-white border-none rounded-xl px-3 py-2 text-xs font-bold outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                  placeholder="e.g. MBBS, MD"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-black text-gray-400 uppercase">Department</label>
                                <input 
                                  disabled={!isEditingProfile}
                                  type="text" 
                                  value={doc.department}
                                  onChange={(e) => {
                                    const newDocs = [...profileForm.visiting_doctors];
                                    newDocs[idx].department = e.target.value;
                                    setProfileForm({ ...profileForm, visiting_doctors: newDocs });
                                  }}
                                  className="w-full bg-white border-none rounded-xl px-3 py-2 text-xs font-bold outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                  placeholder="e.g. Cardiology"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-black text-gray-400 uppercase">Visiting Time</label>
                                <input 
                                  disabled={!isEditingProfile}
                                  type="text" 
                                  value={doc.time}
                                  onChange={(e) => {
                                    const newDocs = [...profileForm.visiting_doctors];
                                    newDocs[idx].time = e.target.value;
                                    setProfileForm({ ...profileForm, visiting_doctors: newDocs });
                                  }}
                                  className="w-full bg-white border-none rounded-xl px-3 py-2 text-xs font-bold outline-hidden focus:ring-2 focus:ring-blue-500/20"
                                  placeholder="e.g. Mon-Fri, 5pm-8pm"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 5. Gallery Upload */}
                  <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 p-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                        <ImageIcon size={20} />
                      </div>
                      <h3 className="text-xl font-black text-gray-900">Clinic Gallery</h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {profileForm.gallery.map((img, idx) => (
                        <div key={idx} className="aspect-square rounded-2xl overflow-hidden relative group">
                          <img src={img} alt="Clinic" className="w-full h-full object-cover" />
                          {isEditingProfile && (
                            <button 
                              onClick={() => {
                                const newGallery = profileForm.gallery.filter((_, i) => i !== idx);
                                setProfileForm({ ...profileForm, gallery: newGallery });
                              }}
                              className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                            >
                              <Trash2 size={20} className="text-white" />
                            </button>
                          )}
                        </div>
                      ))}
                      
                      {isEditingProfile && (
                        <button className="aspect-square rounded-2xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-[#1E88E5] hover:text-[#1E88E5] transition-all bg-gray-50">
                          <Upload size={24} />
                          <span className="text-[10px] font-black uppercase">Upload</span>
                        </button>
                      )}
                    </div>
                    
                    {!isEditingProfile && profileForm.gallery.length === 0 && (
                      <div className="py-12 text-center bg-gray-50 rounded-3xl border border-dashed border-gray-200">
                        <ImageIcon size={40} className="mx-auto text-gray-200 mb-3" />
                        <p className="text-sm font-bold text-gray-400">No images uploaded yet</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Section (30%) */}
                <div className="lg:col-span-3 space-y-8">
                  
                  {/* 1. Profile Completion Card */}
                  <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 p-6">
                    <h4 className="text-sm font-black text-gray-900 mb-4">Profile Completion</h4>
                    <div className="space-y-4">
                      <div className="flex justify-between items-end mb-1">
                        <span className="text-2xl font-black text-[#1E88E5]">85%</span>
                        <span className="text-[10px] font-black text-gray-400 uppercase">Excellent</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: "85%" }}
                          className="h-full bg-[#1E88E5]"
                        />
                      </div>
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-green-600">
                          <CheckCircle2 size={14} /> Basic Info Updated
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-green-600">
                          <CheckCircle2 size={14} /> Clinic Hours Set
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400">
                          <AlertCircle size={14} className="text-orange-400" /> Add Clinic Photos
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. Membership Plan */}
                  <div className="bg-linear-to-br from-[#1E88E5] to-[#1565C0] rounded-[32px] shadow-lg p-6 text-white relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
                    <div className="relative z-10">
                      <div className="flex items-center gap-2 mb-4">
                        <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                          <Crown size={18} className="text-yellow-400" />
                        </div>
                        <span className="text-xs font-black uppercase tracking-widest">Pro Plan</span>
                      </div>
                      <h3 className="text-xl font-black mb-1">Active Subscription</h3>
                      <p className="text-white/70 text-xs font-bold">Renews on Oct 24, 2026</p>
                      <button className="w-full mt-6 bg-white text-[#1E88E5] font-black py-3 rounded-xl text-xs shadow-xl hover:bg-blue-50 transition-all">
                        Upgrade Plan
                      </button>
                    </div>
                  </div>

                  {/* 3. Quick Preview (Patient View Style) */}
                  <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-sm font-black text-gray-900">Patient View Preview</h4>
                      <button className="text-[#1E88E5] text-[10px] font-black uppercase hover:underline flex items-center gap-1">
                        View Full <ExternalLink size={10} />
                      </button>
                    </div>
                    
                    <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-gray-100">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-12 h-12 rounded-xl bg-white shadow-sm overflow-hidden p-1">
                          <img 
                            src={`https://api.dicebear.com/7.x/initials/svg?seed=${profileForm.name || 'Clinic'}&backgroundColor=1E88E5`} 
                            alt="Logo" 
                            className="w-full h-full object-cover rounded-lg"
                          />
                        </div>
                        <div>
                          <p className="text-xs font-black text-gray-900 leading-none">{profileForm.name || "Carebridge Clinic"}</p>
                          <div className="flex items-center gap-1 mt-1">
                            <Star size={10} className="text-yellow-400 fill-yellow-400" />
                            <span className="text-[10px] font-black text-gray-900">4.8</span>
                          </div>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-[10px] font-bold text-gray-500">
                          <MapPin size={12} /> {profileForm.address?.substring(0, 30)}...
                        </div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-green-600">
                          <Clock size={12} /> Open Now • Closes 9 PM
                        </div>
                      </div>
                      <button className="w-full mt-4 bg-[#1E88E5] text-white font-black py-2.5 rounded-xl text-[10px] shadow-md">
                        Book Appointment
                      </button>
                    </div>
                  </div>

                  {/* 4. Location Map */}
                  <div className="bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden">
                    <div className="p-4 border-b border-gray-50 flex items-center justify-between">
                      <h4 className="text-xs font-black text-gray-900">Clinic Location</h4>
                      <MapPin size={14} className="text-[#1E88E5]" />
                    </div>
                    <div className="h-48 bg-gray-100 relative">
                      <img 
                        src="https://api.mapbox.com/styles/v1/mapbox/light-v10/static/pin-s-hospital+1E88E5(73.8567,18.5204)/73.8567,18.5204,14/400x300?access_token=pk.eyJ1IjoiZGV2ZWxvcGVyIiwiYSI6ImNrZnd4eGZ4eDAxM20yc3BicmZ4eGZ4eDAifQ.x" 
                        alt="Map" 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/5"></div>
                      <div className="absolute bottom-3 left-3 right-3">
                        <button className="w-full bg-white/90 backdrop-blur-md text-gray-900 font-black py-2 rounded-xl text-[10px] shadow-lg flex items-center justify-center gap-2">
                          <MapPin size={12} /> Get Directions
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "online_apt" && (
            <motion.div
              key="online_apt"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-xl font-extrabold text-gray-900">New Online Appointments</h2>
                <div className="relative w-full md:w-64">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                   <input 
                     type="text"
                     placeholder="Search requests..."
                     value={appointmentSearch}
                     onChange={(e) => setAppointmentSearch(e.target.value)}
                     className="pl-10 pr-4 py-2 bg-white border border-gray-100 rounded-xl text-sm font-bold shadow-xs outline-none focus:ring-2 focus:ring-[#005f73] w-full"
                   />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4">
                {appointments
                  .filter(a => a.status === 'pending')
                  .filter(a => (a.patientName || "").toLowerCase().includes(appointmentSearch.toLowerCase()))
                  .map((apt) => (
                  <div key={apt.id} className="bg-white p-5 rounded-3xl shadow-xs border border-gray-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:shadow-md transition-all">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-black">
                        <Smartphone size={24} />
                      </div>
                      <div>
                        <h4 className="font-black text-gray-900 group-hover:text-[#005f73] transition-colors">{apt.patientName}</h4>
                        <div className="flex items-center gap-3 mt-1 flex-wrap">
                          <p className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                            <Calendar size={10} /> {apt.appointmentDate}
                          </p>
                          <p className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                            <Clock size={10} /> {apt.appointmentTime || "Not Specified"}
                          </p>
                          <p className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
                            <Phone size={10} /> {apt.patientPhone}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                       <button 
                         onClick={() => handleAcceptOnlineAppointment(apt)}
                         className="flex items-center gap-2 bg-green-500 text-white px-4 py-2 rounded-xl font-black text-xs shadow-sm hover:bg-green-600 transition-all"
                       >
                         <Check size={16} /> Accept
                       </button>
                       <button 
                         onClick={() => handleDenyOnlineAppointment(apt)}
                         className="flex items-center gap-2 bg-red-50 text-red-500 px-4 py-2 rounded-xl font-black text-xs hover:bg-red-100 transition-all"
                       >
                         <X size={16} /> Reject
                       </button>
                    </div>
                  </div>
                ))}
                {appointments.filter(a => a.status === 'pending').length === 0 && (
                  <div className="text-center py-20 bg-white rounded-[40px] border-2 border-dashed border-gray-100">
                    <Smartphone size={48} className="mx-auto text-gray-100 mb-4" />
                    <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">No new online appointments</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "opd" && (
            <motion.div
              key="opd"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900">OPD Queue Management</h2>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{showOpdHistory ? `History: ${opdHistoryDate}` : "Today's Active Queue"}</p>
                </div>
                <div className="flex flex-wrap gap-2 w-full lg:w-auto items-center">
                  <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                    <button 
                      onClick={() => setOpdFilter('all')}
                      className={`px-3 sm:px-4 py-1.5 rounded-lg text-[10px] sm:text-xs font-black transition-all ${opdFilter === 'all' ? "bg-white dark:bg-gray-700 text-[#005f73] dark:text-blue-400 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                    >
                      All
                    </button>
                    <button 
                      onClick={() => setOpdFilter('requested')}
                      className={`px-3 sm:px-4 py-1.5 rounded-lg text-[10px] sm:text-xs font-black transition-all ${opdFilter === 'requested' ? "bg-white dark:bg-gray-700 text-[#005f73] dark:text-blue-400 shadow-sm" : "text-gray-400 hover:text-gray-600"} relative`}
                    >
                      Requests {opdQueue.filter(p => p.status === 'requested').length > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 text-[8px] items-center justify-center text-white">
                            {opdQueue.filter(p => p.status === 'requested').length}
                          </span>
                        </span>
                      )}
                    </button>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                    <button 
                      onClick={() => setIsTokenSystemEnabled(!isTokenSystemEnabled)}
                      className={`shrink-0 px-3 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all ${isTokenSystemEnabled ? "bg-purple-500 text-white" : "bg-gray-200 dark:bg-gray-800 text-gray-500"}`}
                      title={isTokenSystemEnabled ? "Token System: ON" : "Token System: OFF"}
                    >
                      {isTokenSystemEnabled ? <Hash size={16} /> : <Hash size={16} className="opacity-50" />}
                      <span className="hidden sm:inline">{isTokenSystemEnabled ? "Token: ON" : "Token: OFF"}</span>
                    </button>
                    {!showOpdHistory && (
                      <button 
                        onClick={() => setSendTokenEnabled(!sendTokenEnabled)}
                        className={`shrink-0 px-3 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 transition-all ${sendTokenEnabled ? "bg-blue-500 text-white" : "bg-gray-200 dark:bg-gray-800 text-gray-500"}`}
                        title={sendTokenEnabled ? "Send Token Message: ON" : "Send Token Message: OFF"}
                      >
                        {sendTokenEnabled ? <Bell size={16} /> : <BellOff size={16} />}
                        <span className="hidden sm:inline">{sendTokenEnabled ? "SMS: ON" : "SMS: OFF"}</span>
                      </button>
                    )}
                    <button 
                      onClick={() => setShowOpdHistory(!showOpdHistory)}
                      className={`shrink-0 px-3 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2 ${showOpdHistory ? "bg-orange-500 text-white" : "bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-100 dark:border-white/5"}`}
                    >
                      <History size={16} /> {showOpdHistory ? "Queue" : "History"}
                    </button>
                    {!showOpdHistory && (
                      <>
                        <button 
                          onClick={() => setShowEndDayModal(true)}
                          className="shrink-0 bg-green-600 text-white px-3 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2"
                        >
                          <IndianRupee size={16} /> End Day
                        </button>
                        <button 
                          onClick={() => setShowAddOPDModal(true)}
                          className="shrink-0 bg-[#005f73] text-white px-3 py-2 rounded-xl font-bold text-xs sm:text-sm shadow-md flex items-center justify-center gap-2"
                        >
                          <Plus size={16} /> New
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* History Date & Search (Only for history) */}
              {showOpdHistory && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                      <Calendar size={20} className="text-[#005f73]" />
                      <input 
                        type="date" 
                        value={opdHistoryDate}
                        onChange={(e) => setOpdHistoryDate(e.target.value)}
                        className="flex-1 bg-transparent border-none outline-hidden font-bold text-gray-700"
                      />
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
                      <Search size={20} className="text-gray-400" />
                      <input 
                        type="text" 
                        placeholder="Search Patient Name..."
                        value={opdHistorySearch}
                        onChange={(e) => setOpdHistorySearch(e.target.value)}
                        className="flex-1 bg-transparent border-none outline-hidden font-bold text-gray-700"
                      />
                    </div>
                  </div>

                  {/* History Collection Summary */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white p-4 rounded-2xl shadow-sm border-l-4 border-green-500">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Cash</p>
                      <p className="text-lg font-black text-green-600">₹{historyFinance.cash}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border-l-4 border-blue-500">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">PhonePe</p>
                      <p className="text-lg font-black text-blue-600">₹{historyFinance.phonePe}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border-l-4 border-red-500">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Credits</p>
                      <p className="text-lg font-black text-red-600">₹{historyFinance.credit}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border-l-4 border-gray-900">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Patients</p>
                      <p className="text-lg font-black text-gray-900">{historyFinance.patientCount}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Queue Stats & Trend (Only for today) */}
              {!showOpdHistory && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div 
                      onClick={() => setOpdFilter('requested')}
                      className={`bg-white p-4 rounded-2xl shadow-sm border-b-4 border-yellow-500 cursor-pointer hover:shadow-md transition-all ${opdFilter === 'requested' ? 'ring-2 ring-yellow-400' : ''}`}
                    >
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Requests</p>
                      <p className="text-2xl font-black text-yellow-600">{opdQueue.filter(p => p.status === 'requested').length}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border-b-4 border-blue-500">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Waiting</p>
                      <p className="text-2xl font-black text-blue-600">{opdQueue.filter(p => p.status === 'waiting').length}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border-b-4 border-orange-500">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Consulting</p>
                      <p className="text-2xl font-black text-orange-600">{opdQueue.filter(p => p.status === 'consulting').length}</p>
                    </div>
                    <div className="bg-white p-4 rounded-2xl shadow-sm border-b-4 border-green-500">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Completed</p>
                      <p className="text-2xl font-black text-green-600">{opdQueue.filter(p => p.status === 'completed').length}</p>
                    </div>
                  </div>

                  {/* Trend Chart */}
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h4 className="text-sm font-black text-gray-900 uppercase">OPD Patient Trend</h4>
                        <p className="text-[10px] font-bold text-gray-400 uppercase">Last 10 Days Activity</p>
                      </div>
                      <div className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full">
                        <TrendingUp size={14} />
                        <span className="text-[10px] font-black">LIVE TRACKING</span>
                      </div>
                    </div>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={opdTrendData}>
                          <defs>
                            <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#005f73" stopOpacity={0.3}/>
                              <stop offset="95%" stopColor="#005f73" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fontWeight: 'bold', fill: '#9ca3af' }}
                            dy={10}
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fontWeight: 'bold', fill: '#9ca3af' }}
                          />
                          <Tooltip 
                            contentStyle={{ 
                              borderRadius: '16px', 
                              border: 'none', 
                              boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                              fontSize: '12px',
                              fontWeight: 'bold'
                            }}
                          />
                          <Area 
                            type="monotone" 
                            dataKey="count" 
                            stroke="#005f73" 
                            strokeWidth={3}
                            fillOpacity={1} 
                            fill="url(#colorCount)" 
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              )}

              {/* Queue List */}
              <div className="space-y-4">
                {(showOpdHistory 
                  ? opdHistory.filter(p => !opdHistorySearch || p.patientName.toLowerCase().includes(opdHistorySearch.toLowerCase())) 
                  : (opdFilter === 'all' ? opdQueue : opdQueue.filter(p => p.status === opdFilter))
                ).map((patient, index) => (
                  <div 
                    key={`${patient.id}-${index}`} 
                    className={`bg-white dark:bg-gray-800 p-3 sm:p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      patient.status === 'consulting' ? "ring-2 ring-orange-500 ring-offset-2" : ""
                    }`}
                  >
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className={`w-10 h-10 sm:w-12 sm:h-12 shrink-0 rounded-2xl flex flex-col items-center justify-center font-black text-base sm:text-lg ${
                        patient.status === 'completed' ? "bg-green-100 text-green-600" : 
                        patient.status === 'consulting' ? "bg-orange-100 text-orange-600" : 
                        patient.status === 'requested' ? "bg-amber-400 text-white animate-pulse" :
                        "bg-blue-100 text-blue-600"
                      }`}>
                        <span className="text-[8px] sm:text-[10px] opacity-50 leading-none mb-0.5 sm:mb-1 uppercase">Tkn</span>
                        {patient.token || (patient.status === 'requested' ? "?" : "-")}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-extrabold text-gray-900 dark:text-white truncate">{patient.patientName}</h4>
                          {patient.type === 'online' && (
                            <span className="text-[8px] font-black bg-blue-600 text-white px-1.5 py-0.5 rounded uppercase">Online</span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                          <span className="text-[9px] sm:text-[10px] font-bold text-gray-400 uppercase">{patient.patientAge}Y • {patient.patientGender}</span>
                          {patient.appointmentTime && (
                            <span className="text-[9px] sm:text-[10px] font-black text-blue-600 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded flex items-center gap-1">
                              <Clock size={10} /> {patient.appointmentTime}
                            </span>
                          )}
                          <span className={`text-[8px] sm:text-[9px] font-black px-2 py-0.5 rounded uppercase ${
                            patient.status === 'waiting' ? "bg-blue-50 text-blue-600" :
                            patient.status === 'consulting' ? "bg-orange-50 text-orange-600" :
                            patient.status === 'requested' ? "bg-amber-50 text-amber-600" :
                            "bg-green-50 text-green-600"
                          }`}>
                            {patient.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 border-t dark:border-white/5 sm:border-0 pt-2 sm:pt-0">
                      <div className="flex items-center gap-2">
                        {patient.bp && (
                          <span className="text-[9px] font-bold text-gray-500 flex items-center gap-1">
                            <Activity size={10} /> {patient.bp}
                          </span>
                        )}
                        {patient.diagnosis && (
                          <span className="text-[9px] font-black text-orange-600 truncate max-w-[80px] uppercase">
                            {patient.diagnosis}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 sm:gap-2">
                        <a 
                          href={`tel:${patient.patientPhone}`}
                          className="p-1.5 sm:p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 transition-colors"
                          title="Call Patient"
                        >
                          <Phone size={16} />
                        </a>
                        {!showOpdHistory && (
                          <div className="flex items-center gap-1 sm:gap-2">
                            {patient.status === 'requested' && (
                              <>
                                <button 
                                  onClick={() => handleAcceptAppointment(patient)}
                                  className="p-1.5 sm:p-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                                  title="Accept"
                                >
                                  <Check size={16} />
                                </button>
                                <button 
                                  onClick={() => handleDenyAppointment(patient)}
                                  className="p-1.5 sm:p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                                  title="Deny"
                                >
                                  <X size={16} />
                                </button>
                              </>
                            )}
                            {patient.status === 'waiting' && (
                              <button 
                                onClick={() => handleOPDStatusUpdate(patient.id, 'consulting')}
                                className="p-1.5 sm:p-2 bg-orange-100 text-orange-600 rounded-lg hover:bg-orange-200 transition-colors"
                                title="Start"
                              >
                                <ArrowRight size={16} />
                              </button>
                            )}
                            {patient.status === 'consulting' && (
                              <button 
                                onClick={() => {
                                  setSelectedCreditPatient(patient);
                                  setPaymentForm({
                                    totalAmount: String(patient.paymentAmount || ""),
                                    paidAmount: String((Number(patient.cashAmount) || 0) + (Number(patient.phonePeAmount) || 0)),
                                    balance: Number(patient.creditAmount) || 0,
                                    paymentMode: Number(patient.phonePeAmount) > 0 ? "phonepe" : "cash",
                                    note: "OPD Visit"
                                  });
                                  setShowCreditModal(true);
                                }}
                                className="p-1.5 sm:p-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200 transition-colors"
                                title="Finish"
                              >
                                <CheckCircle2 size={16} />
                              </button>
                            )}
                            <button 
                              onClick={() => handleOPDDelete(patient.id)}
                              className="p-1.5 sm:p-2 bg-red-50 text-red-400 rounded-lg hover:bg-red-100 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {(showOpdHistory ? opdHistory : opdQueue).length === 0 && (
                  <div className="text-center py-12 bg-white rounded-3xl border-2 border-dashed border-gray-100">
                    <Users size={48} className="mx-auto text-gray-200 mb-3" />
                    <p className="text-gray-400 font-bold">No patients found.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === "apt_history" && (
            <motion.div
              key="apt_history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900">Appointment History</h2>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Full registry of booked appointments</p>
                </div>
                <div className="w-full md:w-64 relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                    <Search size={16} />
                  </span>
                  <input
                    type="text"
                    placeholder="Search patient name..."
                    value={appointmentSearch}
                    onChange={(e) => setAppointmentSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#005f73] focus:border-transparent outline-none text-sm font-bold shadow-xs"
                  />
                </div>
              </div>

              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Patient Details</th>
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Appointment Date</th>
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Created At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {appointments
                        .filter(a => 
                          (a.patientName || "").toLowerCase().includes(appointmentSearch.toLowerCase()) ||
                          (a.patientPhone || "").includes(appointmentSearch)
                        )
                        .map((apt) => (
                          <tr key={apt.id} className="hover:bg-gray-50 transition-colors group">
                            <td className="px-6 py-4">
                              <p className="font-extrabold text-gray-900 text-sm">{apt.patientName}</p>
                              <p className="text-[10px] font-bold text-gray-400 group-hover:text-[#005f73] transition-colors">{apt.patientPhone}</p>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2 text-xs font-bold text-gray-700">
                                <Calendar size={14} className="text-[#005f73]" /> {apt.appointmentDate}
                              </div>
                              <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 mt-1 uppercase">
                                <Clock size={12} /> {apt.appointmentTime || "Not Specified"}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                                apt.status === 'confirmed' ? 'bg-green-50 text-green-600 border-green-100' :
                                apt.status === 'cancelled' ? 'bg-red-50 text-red-600 border-red-100' :
                                'bg-yellow-50 text-yellow-600 border-yellow-100'
                              }`}>
                                {apt.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">
                                {apt.createdAt ? (apt.createdAt.seconds ? new Date(apt.createdAt.seconds * 1000).toLocaleDateString('en-GB') : new Date(apt.createdAt).toLocaleDateString('en-GB')) : "N/A"}
                              </p>
                              <p className="text-[8px] font-bold text-gray-300">
                                {apt.createdAt ? (apt.createdAt.seconds ? new Date(apt.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(apt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : ""}
                              </p>
                            </td>
                          </tr>
                        ))}
                      {appointments.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-20 text-center">
                            <Calendar size={48} className="mx-auto text-gray-100 mb-4" />
                            <p className="text-gray-400 font-bold italic">No appointment history found.</p>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "credit" && (
            <motion.div
              key="credit"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-4">
                  <h2 className="text-xl font-extrabold text-gray-900">Credit Tracker (उधारी)</h2>
                  <div className="flex bg-gray-100 p-1 rounded-xl">
                    <button 
                      onClick={() => setCreditView('tracker')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${creditView === 'tracker' ? "bg-white text-[#005f73] shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                    >
                      Tracker
                    </button>
                    <button 
                      onClick={() => setCreditView('report')}
                      className={`px-4 py-1.5 rounded-lg text-xs font-black transition-all ${creditView === 'report' ? "bg-white text-[#005f73] shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                    >
                      Report
                    </button>
                  </div>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                  <input 
                    type="text" 
                    placeholder="Search patient name..."
                    value={creditSearch}
                    onChange={(e) => setCreditSearch(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                  />
                </div>
              </div>

              {/* Credit Stats */}
              {creditView === 'tracker' ? (
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-5 rounded-3xl shadow-sm border-b-4 border-red-500">
                    <p className="text-[10px] font-extrabold text-gray-400 uppercase">Total Outstanding</p>
                    <p className="text-2xl font-black text-red-600">
                      ₹{allCreditRecords.reduce((acc, curr) => acc + (curr.balance || 0), 0)}
                    </p>
                  </div>
                  <div className="bg-white p-5 rounded-3xl shadow-sm border-b-4 border-[#005f73]">
                    <p className="text-[10px] font-extrabold text-gray-400 uppercase">Pending Patients</p>
                    <p className="text-2xl font-black text-[#005f73]">
                      {groupedCreditRecords.length}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-5 rounded-3xl shadow-sm border-b-4 border-green-500">
                    <p className="text-[10px] font-extrabold text-gray-400 uppercase">Total Payments Received</p>
                    <p className="text-2xl font-black text-green-600">
                      ₹{allPaymentHistory.reduce((acc, curr) => acc + (curr.paidAmount || 0), 0)}
                    </p>
                  </div>
                  <div className="bg-white p-5 rounded-3xl shadow-sm border-b-4 border-blue-500">
                    <p className="text-[10px] font-extrabold text-gray-400 uppercase">Total Transactions</p>
                    <p className="text-2xl font-black text-blue-600">
                      {allPaymentHistory.length}
                    </p>
                  </div>
                </div>
              )}

              {/* Credit List / Report List */}
              {creditView === 'tracker' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {groupedCreditRecords.map((group, index) => (
                    <div key={`${group.patientPhone}-${index}`} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col gap-4">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center">
                            <Wallet size={24} />
                          </div>
                          <div>
                            <h4 className="font-extrabold text-gray-900">{group.patientName}</h4>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                              {group.patientPhone}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-extrabold text-gray-400 uppercase">Total Paid</p>
                          <p className="text-sm font-bold text-green-600">₹{group.records.reduce((acc: number, r: any) => acc + (r.balance < 0 ? Math.abs(r.balance) : 0), 0)}</p>
                          <p className="text-[10px] font-extrabold text-gray-400 uppercase mt-1">Total Balance</p>
                          <p className="text-xl font-black text-red-600">₹{group.totalBalance}</p>
                        </div>
                      </div>

                      <div className="bg-gray-50/50 rounded-2xl p-4 space-y-3">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Credit History</p>
                        <div className="max-h-40 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                          {[...group.records].sort((a: any, b: any) => {
                            const dateA = a.createdAt?.seconds || (a.createdAt instanceof Date ? a.createdAt.getTime() : 0);
                            const dateB = b.createdAt?.seconds || (b.createdAt instanceof Date ? b.createdAt.getTime() : 0);
                            return dateB - dateA;
                          }).map((rec: any, rIdx: number) => (
                            <div key={rIdx} className="flex justify-between items-center text-xs">
                              <div className="flex flex-col">
                                <span className="font-bold text-gray-700">{formatISTDate(rec.createdAt)}</span>
                                <span className="text-[9px] text-gray-400 font-medium">{rec.note || "No note"}</span>
                              </div>
                              <span className={`font-black ${rec.balance > 0 ? "text-red-500" : "text-green-500"}`}>
                                {rec.balance > 0 ? `+₹${rec.balance}` : `-₹${Math.abs(rec.balance)}`}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex gap-2 pt-2">
                        <button 
                          onClick={() => {
                            const lastRec = group.records[0];
                            sendCreditReminder({
                              patientName: group.patientName,
                              patientPhone: group.patientPhone,
                              balance: group.totalBalance
                            });
                          }}
                          className="flex-1 py-3 bg-[#25D366]/10 text-[#25D366] rounded-xl font-bold text-xs hover:bg-[#25D366]/20 transition-all flex items-center justify-center gap-2"
                        >
                          <MessageSquare size={16} /> Reminder
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedCreditPatient({
                              patientName: group.patientName,
                              patientPhone: group.patientPhone,
                              isGrouped: true
                            });
                            setPaymentForm({
                              totalAmount: "0",
                              paidAmount: "",
                              balance: 0,
                              paymentMode: "cash",
                              note: "Credit Payment"
                            });
                            setShowCreditModal(true);
                          }}
                          className="flex-2 py-3 bg-[#005f73] text-white rounded-xl font-bold text-sm shadow-lg shadow-[#005f73]/20 hover:bg-[#005f73]/90 transition-all flex items-center justify-center gap-2"
                        >
                          <IndianRupee size={16} /> Pay Credit
                        </button>
                      </div>
                    </div>
                  ))}

                  {groupedCreditRecords.length === 0 && (
                    <div className="col-span-full text-center py-12 bg-white rounded-3xl border-2 border-dashed border-gray-100">
                      <AlertCircle size={48} className="mx-auto text-gray-200 mb-3" />
                      <p className="text-gray-400 font-bold">No credit records found.</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {groupedPaymentHistory.map((group, index) => (
                    <div key={`${group.patientPhone}-${index}`} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col gap-4">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-green-50 text-green-500 flex items-center justify-center">
                            <IndianRupee size={24} />
                          </div>
                          <div>
                            <h4 className="font-extrabold text-gray-900">{group.patientName}</h4>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                              {group.patientPhone}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-extrabold text-gray-400 uppercase">Total Pay Credit</p>
                          <p className="text-xl font-black text-green-600">₹{group.totalPaid}</p>
                        </div>
                      </div>

                      <div className="bg-gray-50/50 rounded-2xl p-4 space-y-3">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Payment History</p>
                        <div className="max-h-40 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                          {[...group.history].sort((a: any, b: any) => {
                            const dateA = a.createdAt?.seconds || (a.createdAt instanceof Date ? a.createdAt.getTime() : 0);
                            const dateB = b.createdAt?.seconds || (b.createdAt instanceof Date ? b.createdAt.getTime() : 0);
                            return dateB - dateA;
                          }).map((rec: any, rIdx: number) => (
                            <div key={rIdx} className="flex justify-between items-center text-xs">
                              <div className="flex flex-col">
                                <span className="font-bold text-gray-700">{formatISTDate(rec.createdAt)}</span>
                                <span className="text-[9px] text-gray-400 font-medium uppercase">{rec.paymentMode} • {rec.note || "No note"}</span>
                              </div>
                              <span className="font-black text-green-600">
                                ₹{rec.paidAmount}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}

                  {groupedPaymentHistory.length === 0 && (
                    <div className="col-span-full text-center py-12 bg-white rounded-3xl border-2 border-dashed border-gray-100">
                      <AlertCircle size={48} className="mx-auto text-gray-200 mb-3" />
                      <p className="text-gray-400 font-bold">No payment history found.</p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "marketing" && (
            <motion.div
              key="marketing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <h2 className="text-xl font-extrabold text-gray-900">Smart Marketing</h2>

              {/* Quick Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button 
                  onClick={() => setShowDigitalCardModal(true)}
                  className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center gap-3 hover:shadow-md transition-all"
                >
                  <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center">
                    <QrCode size={24} />
                  </div>
                  <div>
                    <p className="font-extrabold text-gray-900 text-sm">Digital Card</p>
                    <p className="text-[10px] text-gray-400 font-bold mt-1">Manage & Share</p>
                  </div>
                </button>
                <button 
                  onClick={() => setShowHealthTipModal(true)}
                  className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center gap-3 hover:shadow-md transition-all"
                >
                  <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                    <Smartphone size={24} />
                  </div>
                  <div>
                    <p className="font-extrabold text-gray-900 text-sm">Health Tips</p>
                    <p className="text-[10px] text-gray-400 font-bold mt-1">Manage & Share</p>
                  </div>
                </button>
                <button 
                  onClick={() => setShowGeoCampaignModal(true)}
                  className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col items-center text-center gap-3 hover:shadow-md transition-all"
                >
                  <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center">
                    <MapPin size={24} />
                  </div>
                  <div>
                    <p className="font-extrabold text-gray-900 text-sm">Geo Campaign</p>
                    <p className="text-[10px] text-gray-400 font-bold mt-1">Area Wise Targeting</p>
                  </div>
                </button>
              </div>

              {/* Patient Database & Outreach */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <h3 className="text-sm font-black text-gray-900 uppercase flex items-center gap-2">
                    <Users size={18} className="text-[#005f73]" />
                    Patient Database
                  </h3>
                  <div className="flex flex-wrap gap-2 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-48">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                      <input 
                        type="text" 
                        placeholder="Search..."
                        value={marketingSearch}
                        onChange={(e) => setMarketingSearch(e.target.value)}
                        className="w-full bg-gray-50 border-none rounded-xl pl-9 pr-4 py-2 text-xs font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                      />
                    </div>
                    <select 
                      value={marketingFilter}
                      onChange={(e) => setMarketingFilter(e.target.value)}
                      className="bg-gray-50 border-none rounded-xl px-3 py-2 text-xs font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                    >
                      <option value="all">All Patients</option>
                      <option value="bp">High BP (≥140)</option>
                      <option value="sugar">High Sugar (≥140)</option>
                      <option value="regular">Regular Patients (2+ Visits)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-between items-center bg-gray-50 p-3 rounded-2xl">
                  <p className="text-[10px] font-black text-gray-500 uppercase">
                    Selected: {selectedPatients.length} / {filteredMarketingPatients.length}
                  </p>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setSelectedPatients(filteredMarketingPatients.filter(p => p.phone).map(p => p.phone))}
                      className="text-[10px] font-black text-[#005f73] hover:underline"
                    >
                      Select All
                    </button>
                    <button 
                      onClick={() => setSelectedPatients([])}
                      className="text-[10px] font-black text-red-500 hover:underline"
                    >
                      Deselect All
                    </button>
                  </div>
                </div>

                <div className="max-h-96 overflow-y-auto pr-2 no-scrollbar space-y-3">
                  {filteredMarketingPatients.map((patient, index) => (
                    <div 
                      key={`${patient.phone}-${index}`}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-4 ${
                        selectedPatients.includes(patient.phone) ? "bg-[#005f73]/5 border-[#005f73]/20" : "bg-white border-gray-100 hover:border-gray-200"
                      }`}
                      onClick={() => {
                        if (selectedPatients.includes(patient.phone)) {
                          setSelectedPatients(selectedPatients.filter(p => p !== patient.phone));
                        } else {
                          setSelectedPatients([...selectedPatients, patient.phone]);
                        }
                      }}
                    >
                      <div className="flex items-center gap-4 flex-1">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                          selectedPatients.includes(patient.phone) ? "bg-[#005f73] text-white" : "bg-gray-100 text-gray-400"
                        }`}>
                          <User size={20} />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
                          <div>
                            <p className="text-xs font-black text-gray-900">{patient.name}</p>
                            <p className="text-[10px] text-gray-400 font-bold">{patient.phone}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-extrabold text-gray-400 uppercase">Vitals</p>
                            <p className="text-[10px] font-black text-gray-700">
                              BP: {patient.bp || '-'} | Sugar: {patient.sugar || '-'}
                            </p>
                          </div>
                          <div className="hidden sm:block">
                            <p className="text-[10px] font-extrabold text-gray-400 uppercase">Visits</p>
                            <p className="text-[10px] font-black text-gray-700">{patient.visitCount} Visits</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] font-extrabold text-gray-400 uppercase">Last Visit</p>
                            <p className="text-[10px] font-black text-gray-700">{patient.lastVisit || '-'}</p>
                          </div>
                        </div>
                      </div>
                      <input 
                        type="checkbox" 
                        checked={selectedPatients.includes(patient.phone)}
                        onChange={() => {}} // Handled by div onClick
                        className="w-4 h-4 rounded-sm border-gray-300 text-[#005f73] focus:ring-[#005f73]"
                      />
                    </div>
                  ))}
                  {filteredMarketingPatients.length === 0 && (
                    <div className="text-center py-12">
                      <Users size={48} className="mx-auto text-gray-100 mb-3" />
                      <p className="text-gray-400 font-bold text-sm">No patients found matching filters.</p>
                    </div>
                  )}
                </div>

                {selectedPatients.length > 0 && (
                  <button 
                    onClick={() => setShowHealthTipModal(true)}
                    className="w-full bg-[#005f73] text-white font-extrabold py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 hover:bg-[#0a9396] transition-all"
                  >
                    Send Campaign to {selectedPatients.length} Patients <Send size={18} />
                  </button>
                )}
              </div>

              {/* Patient List for Reviews */}
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
                <h3 className="text-sm font-extrabold text-gray-900 mb-4 flex items-center gap-2">
                  <Star size={16} className="text-yellow-500 fill-yellow-500" /> Request Google Reviews
                </h3>
                <div className="space-y-3">
                  {opdQueue.filter(p => p.status === 'completed').map((patient, index) => (
                    <div key={`${patient.id}-${index}`} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl">
                      <div>
                        <p className="font-bold text-gray-900 text-sm">{patient.patientName}</p>
                        <p className="text-[10px] text-gray-500 font-bold">{patient.patientPhone}</p>
                      </div>
                      <button 
                        onClick={() => requestGoogleReview(patient.patientName, patient.patientPhone)}
                        className="bg-white text-[#005f73] border border-gray-200 px-4 py-1.5 rounded-xl text-[10px] font-black shadow-sm hover:bg-gray-50 transition-all"
                      >
                        Request Review
                      </button>
                    </div>
                  ))}
                  {opdQueue.filter(p => p.status === 'completed').length === 0 && (
                    <p className="text-center py-4 text-gray-400 text-xs font-bold italic">
                      Complete patient visits to request reviews.
                    </p>
                  )}
                </div>
              </div>

              {/* Marketing Tips */}
              <div className="bg-linear-to-br from-[#005f73] to-[#0a9396] p-6 rounded-3xl text-white shadow-xl">
                <h3 className="font-extrabold mb-2 flex items-center gap-2">
                  <TrendingUp size={18} /> Marketing Tip
                </h3>
                <p className="text-sm text-white/90 leading-relaxed font-medium">
                  "पेशंटला त्यांच्या वाढदिवसाला शुभेच्छा पाठवल्यास त्यांना क्लिनिकबद्दल आपुलकी वाटते. यामुळे पेशंट पुन्हा येण्याची शक्यता २०% वाढते."
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === "opd_report" && (
            <motion.div
              key="opd_report"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h2 className="text-xl font-extrabold text-gray-900">OPD & Payment Reports</h2>
                <div className="flex flex-wrap items-center gap-3 bg-white p-2 rounded-2xl border border-gray-100 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-400 uppercase">From</span>
                    <input 
                      type="date" 
                      value={reportDateFrom}
                      onChange={(e) => setReportDateFrom(e.target.value)}
                      className="bg-gray-50 border-none rounded-xl px-3 py-1.5 text-xs font-bold outline-hidden"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-gray-400 uppercase">To</span>
                    <input 
                      type="date" 
                      value={reportDateTo}
                      onChange={(e) => setReportDateTo(e.target.value)}
                      className="bg-gray-50 border-none rounded-xl px-3 py-1.5 text-xs font-bold outline-hidden"
                    />
                  </div>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
                  <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-3">
                    <Users size={20} />
                  </div>
                  <p className="text-[10px] font-extrabold text-gray-400 uppercase">Total OPD</p>
                  <p className="text-2xl font-black text-gray-900">
                    {reportFilteredData.reduce((acc, curr) => acc + (curr.totalOPD || 0), 0)}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
                  <div className="w-10 h-10 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center mb-3">
                    <IndianRupee size={20} />
                  </div>
                  <p className="text-[10px] font-extrabold text-gray-400 uppercase">Cash</p>
                  <p className="text-2xl font-black text-green-600">
                    ₹{reportFilteredData.reduce((acc, curr) => acc + (curr.totalCash || 0), 0)}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
                  <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-3">
                    <Smartphone size={20} />
                  </div>
                  <p className="text-[10px] font-extrabold text-gray-400 uppercase">PhonePe</p>
                  <p className="text-2xl font-black text-purple-600">
                    ₹{reportFilteredData.reduce((acc, curr) => acc + (curr.totalPhonePe || 0), 0)}
                  </p>
                </div>
                <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
                  <div className="w-10 h-10 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mb-3">
                    <Wallet size={20} />
                  </div>
                  <p className="text-[10px] font-extrabold text-gray-400 uppercase">Credit</p>
                  <p className="text-2xl font-black text-red-600">
                    ₹{reportFilteredData.reduce((acc, curr) => acc + (curr.totalCredit || 0), 0)}
                  </p>
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* 30 Day Payment Comparison */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-sm font-black text-gray-900 uppercase flex items-center gap-2">
                      <TrendingUp size={18} className="text-[#005f73]" />
                      Payment Trend
                    </h3>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={reportFilteredData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="date" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }}
                          tickFormatter={(str) => str.split('-').slice(1).join('/')}
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }}
                        />
                        <Tooltip 
                          contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend verticalAlign="top" height={36}/>
                        <Bar dataKey="totalCollection" name="Collection" fill="#005f73" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="totalOPD" name="OPD Count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Payment Mode Distribution */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-sm font-black text-gray-900 uppercase flex items-center gap-2">
                      <PieChartIcon size={18} className="text-[#005f73]" />
                      Payment Distribution
                    </h3>
                  </div>
                  <div className="h-72">
                    {reportFilteredData.reduce((acc, curr) => acc + (curr.totalCash || 0) + (curr.totalPhonePe || 0) + (curr.totalCredit || 0), 0) > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { name: 'Cash', value: reportFilteredData.reduce((acc, curr) => acc + (curr.totalCash || 0), 0) },
                              { name: 'PhonePe', value: reportFilteredData.reduce((acc, curr) => acc + (curr.totalPhonePe || 0), 0) },
                              { name: 'Credit', value: reportFilteredData.reduce((acc, curr) => acc + (curr.totalCredit || 0), 0) }
                            ]}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={80}
                            paddingAngle={5}
                            dataKey="value"
                          >
                            <Cell fill="#0ea5e9" />
                            <Cell fill="#a855f7" />
                            <Cell fill="#ef4444" />
                          </Pie>
                          <Tooltip />
                          <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full flex flex-col items-center justify-center text-gray-400">
                        <PieChartIcon size={48} className="mb-3 opacity-20" />
                        <p className="text-xs font-bold uppercase tracking-widest">No payment data for this range</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Detailed History Table */}
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-50 flex justify-between items-center">
                  <h3 className="text-sm font-black text-gray-900 uppercase">Daily History</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase">Date</th>
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase">OPD</th>
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase">Cash</th>
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase">PhonePe</th>
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase">Credit</th>
                        <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {[...reportFilteredData].sort((a, b) => b.date.localeCompare(a.date)).map((summary, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4 font-bold text-gray-900 text-sm">{summary.date}</td>
                          <td className="px-6 py-4 font-bold text-blue-600 text-sm">{summary.totalOPD}</td>
                          <td className="px-6 py-4 font-bold text-green-600 text-sm">₹{summary.totalCash}</td>
                          <td className="px-6 py-4 font-bold text-purple-600 text-sm">₹{summary.totalPhonePe}</td>
                          <td className="px-6 py-4 font-bold text-red-600 text-sm">₹{summary.totalCredit}</td>
                          <td className="px-6 py-4 font-black text-gray-900 text-sm">₹{summary.totalCollection}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "patient_analysis" && (
            <motion.div
              key="patient_analysis"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="bg-white p-6 rounded-3xl shadow-sm">
                <h3 className="text-xl font-extrabold text-[#005f73] mb-6 flex items-center gap-2">
                  <FileSearch size={24} /> Patient Supervision Analysis
                </h3>

                <div className="space-y-8">
                  {/* Pending Requests */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                      <Clock size={16} /> Pending Supervision Requests
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {supervisionRequests.filter(r => r.status === 'pending').length === 0 ? (
                        <div className="col-span-full p-8 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                          <p className="text-gray-400 font-bold">No pending requests</p>
                        </div>
                      ) : (
                        supervisionRequests.filter(r => r.status === 'pending').map((req) => (
                          <div key={req.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all">
                            <div className="flex justify-between items-start mb-4">
                              <div>
                                <h5 className="font-black text-gray-900">{req.patientName}</h5>
                                <p className="text-[10px] font-bold text-gray-400 uppercase">Requested on {formatISTDate(req.createdAt)}</p>
                              </div>
                              <div className="bg-orange-50 text-orange-600 text-[10px] font-black px-2 py-1 rounded-full uppercase">Pending</div>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={() => handleSupervisionAction(req.id, 'accepted')}
                                className="flex-1 bg-green-500 text-white font-bold py-2 rounded-xl text-xs hover:bg-green-600 transition-colors"
                              >
                                Accept
                              </button>
                              <button 
                                onClick={() => handleSupervisionAction(req.id, 'rejected')}
                                className="flex-1 bg-red-50 text-red-500 font-bold py-2 rounded-xl text-xs hover:bg-red-100 transition-colors"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Supervised Patients Data */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                      <UserCheck size={16} /> Supervised Patients
                    </h4>
                    <div className="space-y-4">
                      {supervisedPatients.length === 0 ? (
                        <div className="p-8 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-100">
                          <p className="text-gray-400 font-bold">No supervised patients yet</p>
                        </div>
                      ) : (
                        supervisedPatients.map((patient) => (
                          <div key={patient.id} className="bg-gray-50 p-6 rounded-3xl space-y-6">
                            <div className="flex justify-between items-center">
                              <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-[#005f73] rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg">
                                  {patient.name.charAt(0)}
                                </div>
                                <div>
                                  <h5 className="font-black text-gray-900 text-lg">{patient.name}</h5>
                                  <p className="text-xs font-bold text-gray-400">{patient.phone}</p>
                                </div>
                              </div>
                              <button 
                                onClick={() => {
                                  setMessageForm({ recipient_id: patient.id, recipient_role: 'patient', content: "" });
                                  setActiveTab("inbox");
                                }}
                                className="bg-white text-[#005f73] font-bold px-4 py-2 rounded-xl text-xs shadow-sm border border-gray-100 hover:bg-gray-50"
                              >
                                Send Message
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Medicine History */}
                              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                                <h6 className="text-[10px] font-black text-[#005f73] uppercase tracking-widest mb-4 flex items-center gap-2">
                                  <Pill size={14} /> Medicine Adherence History
                                </h6>
                                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                  {patient.medHistory.length === 0 ? (
                                    <p className="text-xs text-gray-400 italic text-center py-4">No history recorded</p>
                                  ) : (
                                    patient.medHistory.sort((a: any, b: any) => {
                                      const dateA = a.createdAt?.seconds || 0;
                                      const dateB = b.createdAt?.seconds || 0;
                                      return dateB - dateA;
                                    }).map((h: any) => (
                                      <div key={h.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                                        <div>
                                          <p className="text-xs font-black text-gray-900">{h.medicineName}</p>
                                          <p className="text-[9px] font-bold text-gray-400">{formatISTDate(h.createdAt)} at {h.timing}</p>
                                        </div>
                                        <div className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase ${h.status === 'taken' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                          {h.status}
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>

                              {/* Health Logs */}
                              <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                                <h6 className="text-[10px] font-black text-[#0a9396] uppercase tracking-widest mb-4 flex items-center gap-2">
                                  <Activity size={14} /> Health Vitals Log
                                </h6>
                                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                  {patient.logs.length === 0 ? (
                                    <p className="text-xs text-gray-400 italic text-center py-4">No logs recorded</p>
                                  ) : (
                                    patient.logs.sort((a: any, b: any) => {
                                      const dateA = a.createdAt?.seconds || 0;
                                      const dateB = b.createdAt?.seconds || 0;
                                      return dateB - dateA;
                                    }).map((l: any) => (
                                      <div key={l.id} className="p-3 bg-gray-50 rounded-xl border border-gray-100">
                                        <div className="flex justify-between items-center mb-2">
                                          <p className="text-[9px] font-black text-gray-400 uppercase">{formatISTDate(l.createdAt)}</p>
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                          <div className="text-center">
                                            <p className="text-[8px] font-bold text-gray-400 uppercase">BP</p>
                                            <p className="text-xs font-black text-red-500">{l.bp || 'N/A'}</p>
                                          </div>
                                          <div className="text-center">
                                            <p className="text-[8px] font-bold text-gray-400 uppercase">Pulse</p>
                                            <p className="text-xs font-black text-blue-500">{l.pulse || 'N/A'}</p>
                                          </div>
                                          <div className="text-center">
                                            <p className="text-[8px] font-bold text-gray-400 uppercase">Sugar</p>
                                            <p className="text-xs font-black text-orange-500">{l.sugar || 'N/A'}</p>
                                          </div>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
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
              <div id="message-form" className="bg-white p-5 rounded-2xl shadow-sm space-y-4">
                <h3 className="text-[#005f73] font-extrabold text-sm uppercase flex items-center gap-2">
                  <Send size={14} /> {messageForm.recipient_id ? `Reply to ${hospitals.find(h => String(h.id || "") === messageForm.recipient_id)?.name || 'User'}` : 'Send Message'}
                </h3>
                <div className="space-y-3">
                  <select 
                    value={messageForm.recipient_id}
                    onChange={(e) => setMessageForm({ ...messageForm, recipient_id: e.target.value })}
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-bold outline-hidden"
                  >
                    <option value="" disabled>Select Recipient</option>
                    <option value="admin">Carebridge+ Admin</option>
                    <optgroup label="Hospitals">
                      {hospitals.map((h, index) => (
                        <option key={`hosp-${h.id}-${index}`} value={h.id}>{h.name} (Hospital)</option>
                      ))}
                    </optgroup>
                    <optgroup label="Patients">
                      {patientUsers.map((p, index) => (
                        <option key={`pat-${p.id}-${index}`} value={p.id}>{p.name} (Patient)</option>
                      ))}
                    </optgroup>
                  </select>
                  <textarea 
                    value={messageForm.content}
                    onChange={(e) => setMessageForm({ ...messageForm, content: e.target.value })}
                    placeholder="Type your message..."
                    className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 text-sm font-medium outline-hidden min-h-[100px]"
                  />
                  <button 
                    onClick={handleMessageSubmit}
                    className="w-full bg-[#005f73] text-white font-bold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2"
                  >
                    Send Message <ArrowRight size={18} />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-extrabold text-gray-900">Recent Messages</h3>
                {messages.map((msg, index) => (
                  <div key={`${msg.id}-${index}`} className={`bg-white p-4 rounded-2xl shadow-sm border-l-4 border-[#005f73] ${!msg.isRead && msg.receiverId === user.id ? "ring-2 ring-red-500/20" : ""}`}>
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-extrabold text-[#005f73]">
                        {msg.senderId === user.id ? `To: ${msg.receiverName || 'Unknown'}` : (msg.senderName || "Unknown")}
                      </h4>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="text-gray-400 text-[10px] font-bold">{msg.createdAt || msg.created_at ? formatISTDate(msg.createdAt || msg.created_at) : "N/A"}</div>
                          <div className="text-gray-400 text-[9px] font-bold">{msg.created_at ? formatISTTime(msg.created_at) : ""}</div>
                        </div>
                        {msg.sender_id !== user.id && (
                          <button 
                            onClick={() => handleReply(msg)}
                            className="text-[#005f73] text-[10px] font-bold hover:underline"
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
                ))}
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
          confirmText="Yes, Proceed"
        />

        {/* Success Modal with WhatsApp Button */}
        <AnimatePresence>
          {showSuccessModal && (
            <motion.div 
              key="success-modal-wrapper"
              className="fixed inset-0 z-[110] flex items-center justify-center p-4"
            >
              <motion.div 
                key="success-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowSuccessModal(false)}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              />
              <motion.div
                key="success-modal-content"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-sm rounded-3xl shadow-2xl relative overflow-hidden p-6 text-center"
              >
                <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 size={32} />
                </div>
                <h3 className="text-xl font-extrabold text-gray-900 mb-2">Referral Successful!</h3>
                <p className="text-gray-500 text-sm mb-6">
                  Patient <strong>{lastReferralData?.patientName}</strong> has been successfully referred to <strong>{lastReferralData?.hospitalName}</strong>.
                </p>
                
                <div className="space-y-3">
                  <button 
                    onClick={() => sendWhatsAppNotification(lastReferralData)}
                    className="w-full bg-[#25D366] text-white font-extrabold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2"
                  >
                    <MessageSquare size={20} /> Send WhatsApp to Patient
                  </button>
                  <button 
                    onClick={() => setShowSuccessModal(false)}
                    className="w-full bg-gray-100 text-gray-600 font-bold py-3 rounded-xl"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add OPD Modal */}
        <AnimatePresence>
          {showAddOPDModal && (
            <motion.div 
              key="add-opd-modal-wrapper"
              className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
            >
              <motion.div 
                key="add-opd-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowAddOPDModal(false)}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              />
              <motion.div
                key="add-opd-modal-content"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="bg-[#005f73] p-6 text-white">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xl font-extrabold">Add Patient to OPD</h3>
                      <p className="text-white/70 text-xs font-bold mt-1">Token will be generated automatically</p>
                    </div>
                    <button 
                      onClick={() => setShowAddOPDModal(false)}
                      className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
                    >
                      <X size={20} />
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Patient Search */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Search Existing Patient (Name/Phone)</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search size={16} className="text-gray-400" />
                      </div>
                      <input 
                        type="text" 
                        value={patientSearchQuery}
                        onChange={(e) => setPatientSearchQuery(e.target.value)}
                        placeholder="Search to auto-fill..."
                        className="w-full bg-gray-50 border border-gray-100 rounded-2xl pl-10 pr-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                      />
                      {patientSuggestions.length > 0 && (
                        <div className="absolute z-50 w-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                          {patientSuggestions.map((p, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSelectPatient(p)}
                              className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center justify-between border-b border-gray-50 last:border-none"
                            >
                              <div>
                                <p className="text-sm font-black text-gray-900">{p.name}</p>
                                <p className="text-[10px] font-bold text-gray-400">{p.phone}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-[10px] font-bold text-[#005f73] uppercase">Last Visit: {p.lastVisit ? p.lastVisit : 'N/A'}</p>
                                <p className="text-[10px] font-bold text-orange-500 uppercase">Visits: {p.visitCount || 0}</p>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <form onSubmit={handleOPDSubmit} className="space-y-6">
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-extrabold text-[#005f73] uppercase tracking-wider">Patient Information</h4>
                      <div className="grid grid-cols-1 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Full Name</label>
                          <input 
                            required
                            type="text" 
                            value={opdForm.patientName}
                            onChange={(e) => setOpdForm({ ...opdForm, patientName: e.target.value })}
                            placeholder="Enter patient name"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Age</label>
                            <input 
                              required
                              type="number" 
                              value={opdForm.patientAge}
                              onChange={(e) => setOpdForm({ ...opdForm, patientAge: e.target.value })}
                              placeholder="Age"
                              className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Gender</label>
                            <select 
                              value={opdForm.patientGender}
                              onChange={(e) => setOpdForm({ ...opdForm, patientGender: e.target.value })}
                              className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                            >
                              <option value="M">Male</option>
                              <option value="F">Female</option>
                              <option value="O">Other</option>
                            </select>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">WhatsApp Number</label>
                          <input 
                            required
                            type="tel" 
                            value={opdForm.patientPhone}
                            onChange={(e) => setOpdForm({ ...opdForm, patientPhone: e.target.value })}
                            placeholder="10-digit mobile number"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Area/City</label>
                          <input 
                            type="text" 
                            value={opdForm.patientArea}
                            onChange={(e) => setOpdForm({ ...opdForm, patientArea: e.target.value })}
                            placeholder="e.g. Pune"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-[10px] font-extrabold text-[#005f73] uppercase tracking-wider">Vitals & Complaint</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Weight (kg)</label>
                          <input 
                            type="text" 
                            value={opdForm.weight}
                            onChange={(e) => setOpdForm({ ...opdForm, weight: e.target.value })}
                            placeholder="e.g. 70"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">BP (mmHg)</label>
                          <input 
                            type="text" 
                            value={opdForm.bp}
                            onChange={(e) => setOpdForm({ ...opdForm, bp: e.target.value })}
                            placeholder="e.g. 120/80"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Sugar (mg/dL)</label>
                          <input 
                            type="text" 
                            value={opdForm.sugar}
                            onChange={(e) => setOpdForm({ ...opdForm, sugar: e.target.value })}
                            placeholder="e.g. 140"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Temp (°F)</label>
                          <input 
                            type="text" 
                            value={opdForm.temp}
                            onChange={(e) => setOpdForm({ ...opdForm, temp: e.target.value })}
                            placeholder="e.g. 98.6"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Chief Complaint</label>
                        <textarea 
                          value={opdForm.complaint}
                          onChange={(e) => setOpdForm({ ...opdForm, complaint: e.target.value })}
                          placeholder="What is the patient's main issue?"
                          className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden min-h-[80px]"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-[10px] font-extrabold text-[#005f73] uppercase tracking-wider">Diagnosis & Payment</h4>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Diagnosis</label>
                        <textarea 
                          value={opdForm.diagnosis}
                          onChange={(e) => setOpdForm({ ...opdForm, diagnosis: e.target.value })}
                          placeholder="Enter diagnosis..."
                          className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20 h-20 resize-none"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Cash</label>
                          <input 
                            type="number" 
                            value={opdForm.cashAmount}
                            onChange={(e) => setOpdForm({ ...opdForm, cashAmount: e.target.value })}
                            placeholder="₹"
                            className="w-full bg-gray-50 border-none rounded-2xl px-3 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-green-500/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">PhonePe</label>
                          <input 
                            type="number" 
                            value={opdForm.phonePeAmount}
                            onChange={(e) => setOpdForm({ ...opdForm, phonePeAmount: e.target.value })}
                            placeholder="₹"
                            className="w-full bg-gray-50 border-none rounded-2xl px-3 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-purple-500/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Credit</label>
                          <input 
                            type="number" 
                            value={opdForm.creditAmount}
                            onChange={(e) => setOpdForm({ ...opdForm, creditAmount: e.target.value })}
                            placeholder="₹"
                            className="w-full bg-gray-50 border-none rounded-2xl px-3 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-red-500/20"
                          />
                        </div>
                      </div>
                      <div className="mt-2 p-3 bg-[#005f73]/5 rounded-2xl flex justify-between items-center">
                        <span className="text-[10px] font-black text-[#005f73] uppercase">Total Bill</span>
                        <span className="text-sm font-black text-[#005f73]">₹{(parseFloat(opdForm.cashAmount) || 0) + (parseFloat(opdForm.phonePeAmount) || 0) + (parseFloat(opdForm.creditAmount) || 0)}</span>
                      </div>

                    </div>

                    <button 
                      type="submit"
                      className="w-full bg-[#005f73] text-white font-extrabold py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 mt-4"
                    >
                      Add to Queue {isTokenSystemEnabled && "& Send Token"} <ArrowRight size={18} />
                    </button>
                  </form>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Referral Modal */}
      <AnimatePresence>
        {showReferralModal && (
          <motion.div 
            key="referral-modal-wrapper"
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div 
              key="referral-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReferralModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              key="referral-modal-content"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="bg-[#005f73] p-6 text-white">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-extrabold">New Patient Referral</h3>
                    <p className="text-white/70 text-xs font-bold mt-1">To: {selectedHospital?.name}</p>
                  </div>
                  <button onClick={() => setShowReferralModal(false)} className="text-white/50 hover:text-white">
                    <X size={24} />
                  </button>
                </div>
              </div>

              <div className="p-6 overflow-y-auto bg-gray-50 flex-grow">
                <form onSubmit={handleReferralSubmit} className="space-y-6">
                  <div className="bg-white p-4 rounded-2xl shadow-sm space-y-4">
                    <h4 className="text-[#005f73] font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-2">
                      <User size={14} /> Patient Information
                    </h4>
                    <div className="space-y-3">
                      <div className="relative">
                        <input 
                          type="text" 
                          required
                          value={referralForm.patientName}
                          onChange={(e) => setReferralForm({ ...referralForm, patientName: e.target.value })}
                          className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]" 
                          placeholder="Patient Full Name" 
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <input 
                          type="number" 
                          required
                          value={referralForm.patientAge}
                          onChange={(e) => setReferralForm({ ...referralForm, patientAge: e.target.value })}
                          className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]" 
                          placeholder="Age" 
                        />
                        <select
                          required
                          value={referralForm.patientGender}
                          onChange={(e) => setReferralForm({ ...referralForm, patientGender: e.target.value })}
                          className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]"
                        >
                          <option value="M">Male</option>
                          <option value="F">Female</option>
                          <option value="O">Other</option>
                        </select>
                      </div>
                      <input 
                        type="tel" 
                        required
                        value={referralForm.patientPhone}
                        onChange={(e) => setReferralForm({ ...referralForm, patientPhone: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]" 
                        placeholder="Contact No." 
                      />
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl shadow-sm space-y-4">
                    <h4 className="text-[#005f73] font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-2">
                      <Stethoscope size={14} /> Clinical Details
                    </h4>
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Patient Condition</label>
                        <select 
                          required
                          value={referralForm.patientCondition}
                          onChange={(e) => setReferralForm({ ...referralForm, patientCondition: e.target.value })}
                          className={`w-full border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73] ${
                            referralForm.patientCondition === 'Emergency' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'
                          }`}
                        >
                          <option value="Stable">Stable</option>
                          <option value="Emergency Stable">Emergency Stable</option>
                          <option value="Emergency">Emergency</option>
                        </select>
                      </div>
                      <select 
                        required
                        value={referralForm.department}
                        onChange={(e) => setReferralForm({ ...referralForm, department: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]"
                      >
                        <option value="" disabled>Select Department</option>
                        <option value="All Departments">All Departments</option>
                        {selectedHospital?.departments && (
                          Array.isArray(selectedHospital.departments) 
                            ? selectedHospital.departments 
                            : String(selectedHospital.departments).split(',')
                        ).map((dept: any, idx: number) => {
                          const d = String(dept).trim();
                          if (!d) return null;
                          return <option key={`${d}-${idx}`} value={d}>{d}</option>;
                        })}
                      </select>

                      <select 
                        required
                        value={referralForm.doctorId}
                        onChange={(e) => {
                          const doc = selectedHospitalDoctors.find(d => d.id === e.target.value);
                          setReferralForm({ 
                            ...referralForm, 
                            doctorId: e.target.value,
                            doctorName: doc ? doc.name : (e.target.value === "any" ? "any" : "")
                          });
                        }}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]"
                      >
                        <option value="" disabled>Select Doctor</option>
                        <option value="any">Any Available Doctor</option>
                        {selectedHospitalDoctors.map((doc: any, index: number) => (
                          <option key={`${doc.id}-${index}`} value={doc.id}>{doc.name} ({doc.specialization || 'General'})</option>
                        ))}
                      </select>
                      <input 
                        type="text" 
                        required
                        value={referralForm.diagnosis}
                        onChange={(e) => setReferralForm({ ...referralForm, diagnosis: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]" 
                        placeholder="Diagnosis" 
                      />
                      <textarea 
                        value={referralForm.note}
                        onChange={(e) => setReferralForm({ ...referralForm, note: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-medium outline-hidden focus:ring-2 focus:ring-[#005f73] min-h-[80px]" 
                        placeholder="Note to Hospital (Optional)" 
                      />
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl shadow-sm space-y-4">
                    <h4 className="text-[#005f73] font-extrabold text-[10px] uppercase tracking-wider flex items-center gap-2">
                      <IndianRupee size={14} /> Financial Status
                    </h4>
                    <select 
                      required
                      value={referralForm.economicalCondition}
                      onChange={(e) => setReferralForm({ ...referralForm, economicalCondition: e.target.value })}
                      className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]"
                    >
                      <option value="" disabled>Select Condition</option>
                      <option value="General (Paying)">General (Paying)</option>
                      <option value="MJPJAY Scheme">MJPJAY Scheme</option>
                      <option value="PMJAY (Ayushman)">PMJAY (Ayushman)</option>
                      <option value="Corporate Insurance">Corporate Insurance</option>
                    </select>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Applicable Scheme</label>
                      <select 
                        required
                        value={referralForm.applicableScheme}
                        onChange={(e) => setReferralForm({ ...referralForm, applicableScheme: e.target.value })}
                        className="w-full bg-gray-50 border border-gray-100 rounded-xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]"
                      >
                        <option value="" disabled>Select Scheme</option>
                        <option value="No Scheme">No Scheme / Private</option>
                        {selectedHospital?.schemes && (
                          Array.isArray(selectedHospital.schemes) 
                            ? selectedHospital.schemes 
                            : String(selectedHospital.schemes).split(',')
                        ).map((scheme: any, idx: number) => {
                          const s = String(scheme).trim();
                          if (!s) return null;
                          return <option key={`${s}-${idx}`} value={s}>{s}</option>;
                        })}
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-3 pb-6">
                    <button 
                      type="button" 
                      onClick={() => setShowReferralModal(false)}
                      className="flex-1 bg-gray-200 text-gray-700 font-bold py-3 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="flex-2 bg-[#005f73] text-white font-bold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2"
                    >
                      Submit Referral <Send size={18} />
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hospital Profile Modal */}
      <AnimatePresence>
        {showProfileModal && (
          <motion.div 
            key="profile-modal-wrapper"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          >
            <motion.div 
              key="profile-modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowProfileModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div
              key="profile-modal-content"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="bg-gray-50 p-6 border-b border-gray-100 shrink-0">
                <div className="flex justify-between items-start">
                  <div>
                    <span className={`px-3 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 shadow-sm mb-2 w-fit ${
                      selectedHospital?.tier === 'premium' ? "bg-linear-to-r from-[#005f73] to-[#023e8a] text-white" :
                      selectedHospital?.tier === 'priority' ? "bg-linear-to-r from-[#0a9396] to-[#0077b6] text-white" :
                      "bg-linear-to-r from-[#ee9b00] to-[#ca6702] text-white"
                    }`}>
                      {selectedHospital?.tier === 'premium' && <Crown size={10} />}
                      {String(selectedHospital?.tier || "").toUpperCase()} PARTNER
                    </span>
                    <h3 className="text-xl font-extrabold text-gray-900">{selectedHospital?.name}</h3>
                  </div>
                  <button onClick={() => setShowProfileModal(false)} className="text-gray-400 hover:text-gray-600">
                    <X size={24} />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6 overflow-y-auto">
                <div>
                  <p className="text-gray-500 text-xs font-bold flex items-center gap-2">
                    <MapPin size={14} className="text-red-500" />
                    {selectedHospital?.city}
                  </p>
                  <div className="mt-4">
                    <a 
                      href={`tel:${selectedHospital?.helpline}`}
                      className="w-full border border-green-600 text-green-600 py-3 rounded-xl font-bold text-sm hover:bg-green-600 hover:text-white transition-all flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Phone size={18} /> Join Call / Reception
                    </a>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-6">
                  <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-3 block">
                    <Activity size={12} className="inline mr-1" /> Bed Availability
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-red-50 p-2 rounded-xl border border-red-100 text-center">
                      <p className="text-[8px] font-bold text-red-400 uppercase">ICU</p>
                      <p className="text-sm font-black text-red-600">{selectedHospital?.bedsICU || 0}</p>
                    </div>
                    <div className="bg-blue-50 p-2 rounded-xl border border-blue-100 text-center">
                      <p className="text-[8px] font-bold text-blue-400 uppercase">General</p>
                      <p className="text-sm font-black text-blue-600">{selectedHospital?.bedsGeneral || 0}</p>
                    </div>
                    <div className="bg-orange-50 p-2 rounded-xl border border-orange-100 text-center">
                      <p className="text-[8px] font-bold text-orange-400 uppercase">Ventilator</p>
                      <p className="text-sm font-black text-orange-600">{selectedHospital?.bedsVentilator || 0}</p>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-6">
                  <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-3 block">
                    <ShieldAlert size={12} className="inline mr-1 text-red-500" /> Emergency & Ambulance
                  </label>
                  <div className="space-y-3">
                    {selectedHospital?.emergencyContact && (
                      <div className="flex justify-between items-center bg-red-50 p-3 rounded-xl border border-red-100">
                        <div>
                          <p className="text-[8px] font-bold text-red-400 uppercase">Emergency Line</p>
                          <p className="text-xs font-black text-red-600">{selectedHospital.emergencyContact}</p>
                        </div>
                        <a href={`tel:${selectedHospital.emergencyContact}`} className="bg-red-500 text-white p-2 rounded-lg shadow-sm">
                          <Phone size={14} />
                        </a>
                      </div>
                    )}
                    <div className="flex justify-between items-center bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <div>
                        <p className="text-[8px] font-bold text-gray-400 uppercase">Ambulance ({selectedHospital?.ambulanceStatus || 'Available'})</p>
                        <p className="text-xs font-black text-gray-700">{selectedHospital?.ambulanceContact || 'N/A'}</p>
                      </div>
                      {selectedHospital?.ambulanceContact && (
                        <a href={`tel:${selectedHospital.ambulanceContact}`} className="bg-[#005f73] text-white p-2 rounded-lg shadow-sm">
                          <Smartphone size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {selectedHospital?.admissionNotes && (
                  <div className="border-t border-gray-100 pt-6">
                    <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-2 block">
                      <FileText size={12} className="inline mr-1" /> Admission Guidelines
                    </label>
                    <p className="text-[11px] font-bold text-gray-600 bg-amber-50 p-3 rounded-xl border border-amber-100 leading-relaxed">
                      {selectedHospital.admissionNotes}
                    </p>
                  </div>
                )}

                {selectedHospital?.webinarLink && (
                  <div className="border-t border-gray-100 pt-6">
                    <a 
                      href={selectedHospital.webinarLink} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full bg-blue-50 text-blue-600 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-blue-100 hover:bg-blue-100 transition-all"
                    >
                      <ExternalLink size={14} /> View Training / Webinar
                    </a>
                  </div>
                )}

                <div className="border-t border-gray-100 pt-6">
                  <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-3 block">
                    <Stethoscope size={12} className="inline mr-1" /> Departments
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {String(selectedHospital?.departments || "").split(',').map((d: string, idx: number) => (
                      <span key={`${d}-${idx}`} className="bg-blue-50 text-blue-600 text-[10px] font-extrabold px-3 py-1 rounded-full border border-blue-100">
                        {d.trim()}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-6">
                  <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-3 block">
                    <FileText size={12} className="inline mr-1" /> Accepted Schemes
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {String(selectedHospital?.schemes || "").split(',').map((s: string, idx: number) => (
                      <span key={`${s}-${idx}`} className="bg-[#e0f2f1] text-[#0a9396] text-[10px] font-extrabold px-3 py-1 rounded-full border border-[#b2dfdb]">
                        {s.trim()}
                      </span>
                    ))}
                  </div>
                </div>

                {selectedHospitalDoctors.length > 0 && (
                  <div className="border-t border-gray-100 pt-6">
                    <label className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider mb-3 block">
                      <UserMd size={12} className="inline mr-1" /> Doctors & Specialists
                    </label>
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                      {selectedHospitalDoctors.map((doc: any, index: number) => (
                        <div key={`${doc.id}-${index}`} className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                          <h6 className="font-extrabold text-gray-900 text-xs">{doc.name}</h6>
                          <p className="text-gray-500 text-[10px] font-bold uppercase">{doc.qualification}</p>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                            <p className="text-[#00796b] text-[10px] font-bold flex items-center gap-1">
                              <Stethoscope size={10} /> {doc.department || 'General'}
                            </p>
                            <p className="text-orange-600 text-[10px] font-bold flex items-center gap-1">
                              <Clock size={10} /> {doc.timing || 'N/A'}
                            </p>
                            {doc.contact && (
                              <p className="text-blue-600 text-[10px] font-bold flex items-center gap-1">
                                <Phone size={10} /> {doc.contact}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-6 bg-gray-50 flex gap-3">
                <button 
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1 bg-white border border-gray-200 text-gray-600 font-bold py-3 rounded-xl flex items-center justify-center gap-2"
                >
                  <ChevronLeft size={18} /> Back to List
                </button>
                <button 
                  onClick={() => { setShowProfileModal(false); setShowReferralModal(true); }}
                  className="flex-1 bg-[#005f73] text-white font-bold py-3 rounded-xl shadow-lg flex items-center justify-center gap-2"
                >
                  <Share2 size={18} /> Refer Patient
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Credit / Payment Modal */}
      <AnimatePresence>
          {showCreditModal && (
            <motion.div 
              key="credit-modal-wrapper"
              className="fixed inset-0 z-[110] flex items-center justify-center p-4"
            >
              <motion.div 
                key="credit-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowCreditModal(false)}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              />
              <motion.div
                key="credit-modal-content"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-md rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="bg-[#005f73] p-6 text-white flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-extrabold">Payment & Credit</h3>
                    <p className="text-white/70 text-xs font-bold mt-1">Patient: {selectedCreditPatient?.patientName}</p>
                  </div>
                  <button onClick={() => setShowCreditModal(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handlePaymentSubmit} className="p-6 space-y-5 overflow-y-auto no-scrollbar">
                  {selectedCreditPatient?.isGrouped && (
                    <div className="bg-red-50 p-4 rounded-2xl flex justify-between items-center border border-red-100">
                      <span className="text-[10px] font-black text-red-500 uppercase tracking-wider">Total Outstanding</span>
                      <span className="text-xl font-black text-red-600">₹{groupedCreditRecords.find(g => g.patientPhone === selectedCreditPatient.patientPhone)?.totalBalance || 0}</span>
                    </div>
                  )}

                  {!selectedCreditPatient?.isGrouped && (
                    <div className="space-y-3">
                      {selectedCreditPatient?.id && opdQueue.find(p => p.id === selectedCreditPatient.id) && (
                        <div className="bg-blue-50 p-4 rounded-2xl space-y-2 border border-blue-100">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-black text-blue-500 uppercase">Registered Payments</span>
                            <span className="text-sm font-black text-blue-700">₹{selectedCreditPatient.paymentAmount}</span>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div className="bg-white/50 p-2 rounded-xl text-center">
                              <p className="text-[8px] font-bold text-gray-400 uppercase">Cash</p>
                              <p className="text-xs font-black text-green-600">₹{selectedCreditPatient.cashAmount || 0}</p>
                            </div>
                            <div className="bg-white/50 p-2 rounded-xl text-center">
                              <p className="text-[8px] font-bold text-gray-400 uppercase">PhonePe</p>
                              <p className="text-xs font-black text-purple-600">₹{selectedCreditPatient.phonePeAmount || 0}</p>
                            </div>
                            <div className="bg-white/50 p-2 rounded-xl text-center">
                              <p className="text-[8px] font-bold text-gray-400 uppercase">Credit</p>
                              <p className="text-xs font-black text-red-600">₹{selectedCreditPatient.creditAmount || 0}</p>
                            </div>
                          </div>
                          <p className="text-[9px] text-blue-400 font-bold text-center italic">These details will be saved to your payment records.</p>
                        </div>
                      )}
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Quick Fee Selection</label>
                      <div className="flex gap-2">
                        {[100, 200, 500].map((fee, index) => (
                          <button 
                            key={`${fee}-${index}`}
                            type="button"
                            onClick={() => setPaymentForm({ ...paymentForm, totalAmount: String(fee), paidAmount: String(fee) })}
                            className={`flex-1 py-2 rounded-xl text-sm font-black border-2 transition-all ${
                              paymentForm.totalAmount === String(fee) ? "bg-[#005f73] text-white border-[#005f73]" : "bg-white text-gray-600 border-gray-100 hover:border-gray-200"
                            }`}
                          >
                            ₹{fee}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    {!selectedCreditPatient?.isGrouped && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Total Bill (₹)</label>
                        <input 
                          required
                          type="number" 
                          value={paymentForm.totalAmount}
                          onChange={(e) => setPaymentForm({ ...paymentForm, totalAmount: e.target.value })}
                          placeholder="e.g. 500"
                          className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                        />
                      </div>
                    )}
                    <div className={selectedCreditPatient?.isGrouped ? "col-span-2 space-y-1" : "space-y-1"}>
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">{selectedCreditPatient?.isGrouped ? "Paying Amount (₹)" : "Paid Amount (₹)"}</label>
                      <input 
                        required
                        type="number" 
                        value={paymentForm.paidAmount}
                        onChange={(e) => setPaymentForm({ ...paymentForm, paidAmount: e.target.value })}
                        placeholder={selectedCreditPatient?.isGrouped ? "Enter amount to pay" : "e.g. 300"}
                        className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-[#005f73]/20"
                      />
                    </div>
                  </div>

                  {!selectedCreditPatient?.isGrouped && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Payment Mode</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['cash', 'phonepe', 'credit'].map((mode, index) => (
                          <button 
                            key={`${mode}-${index}`}
                            type="button"
                            onClick={() => {
                              if (mode === 'credit') {
                                setPaymentForm({ ...paymentForm, paymentMode: mode, paidAmount: "0" });
                              } else {
                                setPaymentForm({ ...paymentForm, paymentMode: mode, paidAmount: paymentForm.totalAmount });
                              }
                            }}
                            className={`py-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all ${
                              paymentForm.paymentMode === mode ? "bg-[#005f73] text-white border-[#005f73]" : "bg-white text-gray-600 border-gray-100"
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedCreditPatient?.isGrouped && (
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Payment Mode</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['cash', 'phonepe'].map((mode, index) => (
                          <button 
                            key={`${mode}-${index}`}
                            type="button"
                            onClick={() => setPaymentForm({ ...paymentForm, paymentMode: mode })}
                            className={`py-2 rounded-xl text-[10px] font-black uppercase border-2 transition-all ${
                              paymentForm.paymentMode === mode ? "bg-[#005f73] text-white border-[#005f73]" : "bg-white text-gray-600 border-gray-100"
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-gray-50 p-4 rounded-2xl flex justify-between items-center">
                    <span className="text-xs font-extrabold text-gray-500 uppercase">{selectedCreditPatient?.isGrouped ? "Remaining Balance" : "Balance (उधारी)"}</span>
                    <span className={`text-xl font-black ${
                      selectedCreditPatient?.isGrouped 
                        ? ((groupedCreditRecords.find(g => g.patientPhone === selectedCreditPatient.patientPhone)?.totalBalance || 0) - Number(paymentForm.paidAmount) > 0 ? "text-red-600" : "text-green-600")
                        : (Number(paymentForm.totalAmount) - Number(paymentForm.paidAmount) > 0 ? "text-red-600" : "text-green-600")
                    }`}>
                      ₹{selectedCreditPatient?.isGrouped 
                        ? Math.max(0, (groupedCreditRecords.find(g => g.patientPhone === selectedCreditPatient.patientPhone)?.totalBalance || 0) - Number(paymentForm.paidAmount))
                        : Math.max(0, Number(paymentForm.totalAmount) - Number(paymentForm.paidAmount))}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Note (Optional)</label>
                    <textarea 
                      value={paymentForm.note}
                      onChange={(e) => setPaymentForm({ ...paymentForm, note: e.target.value })}
                      placeholder="e.g. Will pay remaining next week"
                      className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden min-h-[80px]"
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-[#005f73] text-white font-extrabold py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2"
                  >
                    Save Payment Record <ArrowRight size={18} />
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Digital Card Modal */}
        <AnimatePresence>
          {showDigitalCardModal && (
            <motion.div 
              key="digital-card-modal-wrapper"
              className="fixed inset-0 z-[110] flex items-center justify-center p-4"
            >
              <motion.div 
                key="digital-card-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowDigitalCardModal(false)}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              />
              <motion.div
                key="digital-card-modal-content"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="bg-blue-600 p-6 text-white flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-extrabold">Digital Clinic Card</h3>
                    <p className="text-white/70 text-xs font-bold mt-1">Manage and share your digital presence</p>
                  </div>
                  <button onClick={() => setShowDigitalCardModal(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20">
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto no-scrollbar space-y-8">
                  {/* View Toggle */}
                  <div className="flex bg-gray-100 p-1 rounded-2xl">
                    <button 
                      onClick={() => setCardView('gallery')}
                      className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${cardView === 'gallery' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                    >
                      Gallery
                    </button>
                    <button 
                      onClick={() => setCardView('create')}
                      className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${cardView === 'create' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                    >
                      Customize & Create
                    </button>
                  </div>

                  {cardView === 'gallery' ? (
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-black text-gray-900 uppercase">Your Gallery</h4>
                        <label className="bg-blue-50 text-blue-600 px-4 py-2 rounded-xl text-xs font-black cursor-pointer hover:bg-blue-100 transition-all flex items-center gap-2">
                          <Upload size={14} /> Add from Gallery
                          <input type="file" accept="image/*" onChange={handleAddDigitalCard} className="hidden" />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {digitalCards.map((card, index) => (
                          <div key={`${card.id}-${index}`} className="relative group aspect-square rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
                            <img src={card.imageUrl} alt="Digital Card" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button 
                                onClick={() => {
                                  if (selectedPatients.length === 0) {
                                    setConfirmModal({
                                      isOpen: true,
                                      title: "No Patients Selected",
                                      message: "Please select at least one patient from the list below to send this digital card.",
                                      type: 'warning',
                                      onConfirm: () => {}
                                    });
                                    return;
                                  }
                                  if (selectedPatients.length === 1) {
                                    sendMarketingContent(card.imageUrl, selectedPatients[0], 'card');
                                  } else {
                                    // For multiple, use general share and let user pick contacts
                                    sendMarketingContent(card.imageUrl, "", 'card');
                                  }
                                }}
                                className="p-2 bg-white text-blue-600 rounded-lg shadow-lg hover:scale-110 transition-transform"
                                title="Send to Selected"
                              >
                                <Send size={16} />
                              </button>
                              <button 
                                onClick={() => {
                                  setConfirmModal({
                                    isOpen: true,
                                    title: "Send to All",
                                    message: "Send to ALL patients?",
                                    type: 'info',
                                    onConfirm: () => {
                                      // Use general share and let user pick contacts in WhatsApp
                                      sendMarketingContent(card.imageUrl, "", 'card');
                                      setConfirmModal({ ...confirmModal, isOpen: false });
                                    }
                                  });
                                }}
                                className="p-2 bg-white text-green-600 rounded-lg shadow-lg hover:scale-110 transition-transform"
                                title="Send to All"
                              >
                                <Users size={16} />
                              </button>
                              <button 
                                onClick={() => firebaseService.deleteDocument('digital_cards', card.id)}
                                className="p-2 bg-white text-red-600 rounded-lg shadow-lg hover:scale-110 transition-transform"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                        {digitalCards.length === 0 && (
                          <div className="col-span-full py-12 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                            <ImageIcon size={32} className="mx-auto text-gray-300 mb-2" />
                            <p className="text-gray-400 text-xs font-bold">No cards in gallery</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Clinic Name</label>
                          <input 
                            type="text" 
                            value={cardEditor.clinicName}
                            onChange={(e) => setCardEditor({ ...cardEditor, clinicName: e.target.value })}
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Dr. Name</label>
                          <input 
                            type="text" 
                            value={cardEditor.drName}
                            onChange={(e) => setCardEditor({ ...cardEditor, drName: e.target.value })}
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Visiting Dr.</label>
                          <input 
                            type="text" 
                            value={cardEditor.visitingDr}
                            onChange={(e) => setCardEditor({ ...cardEditor, visitingDr: e.target.value })}
                            placeholder="e.g. Dr. Sharma"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Contact No.</label>
                          <input 
                            type="text" 
                            value={cardEditor.contactNo}
                            onChange={(e) => setCardEditor({ ...cardEditor, contactNo: e.target.value })}
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Date</label>
                          <input 
                            type="text" 
                            value={cardEditor.date}
                            onChange={(e) => setCardEditor({ ...cardEditor, date: e.target.value })}
                            placeholder="e.g. Every Sunday"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Time</label>
                          <input 
                            type="text" 
                            value={cardEditor.time}
                            onChange={(e) => setCardEditor({ ...cardEditor, time: e.target.value })}
                            placeholder="e.g. 10 AM to 2 PM"
                            className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Address</label>
                        <input 
                          type="text" 
                          value={cardEditor.address}
                          onChange={(e) => setCardEditor({ ...cardEditor, address: e.target.value })}
                          className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Facilities / Services</label>
                        <textarea 
                          value={cardEditor.facilities}
                          onChange={(e) => setCardEditor({ ...cardEditor, facilities: e.target.value })}
                          placeholder="e.g. X-Ray, Blood Test, Pharmacy"
                          className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20 min-h-[60px]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Special Offer / Note</label>
                        <input 
                          type="text" 
                          value={cardEditor.offer}
                          onChange={(e) => setCardEditor({ ...cardEditor, offer: e.target.value })}
                          placeholder="e.g. 20% Off on First Visit"
                          className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-blue-600/20"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Background Color 1</label>
                          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-2xl">
                            <input 
                              type="color" 
                              value={cardEditor.bgColor1}
                              onChange={(e) => setCardEditor({ ...cardEditor, bgColor1: e.target.value })}
                              className="w-10 h-10 border-none rounded-xl cursor-pointer"
                            />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">{cardEditor.bgColor1}</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Background Color 2</label>
                          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-2xl">
                            <input 
                              type="color" 
                              value={cardEditor.bgColor2}
                              onChange={(e) => setCardEditor({ ...cardEditor, bgColor2: e.target.value })}
                              className="w-10 h-10 border-none rounded-xl cursor-pointer"
                            />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">{cardEditor.bgColor2}</span>
                          </div>
                        </div>
                      </div>

                      <button 
                        onClick={handleCreateDigitalCard}
                        className="w-full bg-blue-600 text-white font-extrabold py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 hover:bg-blue-700 transition-all"
                      >
                        Create & Save Card <Plus size={18} />
                      </button>
                    </div>
                  )}

                  {/* Patient Selection */}
                  <div className="border-t border-gray-100 pt-6">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-sm font-black text-gray-900 uppercase">Select Patients ({selectedPatients.length})</h4>
                      <button 
                        onClick={() => setSelectedPatients(selectedPatients.length === allPatients.length ? [] : allPatients.filter(p => p.phone).map(p => p.phone))}
                        className="text-blue-600 text-xs font-black hover:underline"
                      >
                        {selectedPatients.length === allPatients.length ? "Deselect All" : "Select All"}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                      {allPatients.map((patient, index) => (
                        <label key={`${patient.phone}-${index}`} className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                          selectedPatients.includes(patient.phone) ? "bg-blue-50 border-blue-200" : "bg-white border-gray-100 hover:border-gray-200"
                        }`}>
                          <div className="flex items-center gap-3">
                            <input 
                              type="checkbox" 
                              checked={selectedPatients.includes(patient.phone)}
                              onChange={() => {
                                if (selectedPatients.includes(patient.phone)) {
                                  setSelectedPatients(selectedPatients.filter(p => p !== patient.phone));
                                } else {
                                  setSelectedPatients([...selectedPatients, patient.phone]);
                                }
                              }}
                              className="w-4 h-4 rounded-sm border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <div>
                              <p className="text-xs font-black text-gray-900">{patient.name}</p>
                              <p className="text-[10px] text-gray-400 font-bold">{patient.phone}</p>
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Health Tip Modal */}
        <AnimatePresence>
          {showHealthTipModal && (
            <motion.div 
              key="health-tip-modal-wrapper"
              className="fixed inset-0 z-[110] flex items-center justify-center p-4"
            >
              <motion.div 
                key="health-tip-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowHealthTipModal(false)}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              />
              <motion.div
                key="health-tip-modal-content"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="bg-emerald-600 p-6 text-white flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-extrabold">Health Tips & Advice</h3>
                    <p className="text-white/70 text-xs font-bold mt-1">Share wellness tips with your patients</p>
                  </div>
                  <button onClick={() => setShowHealthTipModal(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20">
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto no-scrollbar space-y-8">
                  {/* View Toggle */}
                  <div className="flex bg-gray-100 p-1 rounded-2xl">
                    <button 
                      onClick={() => setTipView('gallery')}
                      className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${tipView === 'gallery' ? "bg-white text-emerald-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                    >
                      Gallery
                    </button>
                    <button 
                      onClick={() => setTipView('create')}
                      className={`flex-1 py-2 rounded-xl text-xs font-black transition-all ${tipView === 'create' ? "bg-white text-emerald-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                    >
                      Customize & Create
                    </button>
                  </div>

                  {tipView === 'gallery' ? (
                    <div>
                      <div className="flex justify-between items-center mb-4">
                        <h4 className="text-sm font-black text-gray-900 uppercase">Tips Gallery</h4>
                        <label className="bg-emerald-50 text-emerald-600 px-4 py-2 rounded-xl text-xs font-black cursor-pointer hover:bg-emerald-100 transition-all flex items-center gap-2">
                          <Upload size={14} /> Add Tip Image
                          <input type="file" accept="image/*" onChange={handleAddHealthTip} className="hidden" />
                        </label>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {healthTips.map((tip, index) => (
                          <div key={`${tip.id}-${index}`} className="relative group aspect-square rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
                            <img src={tip.imageUrl} alt="Health Tip" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button 
                                onClick={() => {
                                  if (selectedPatients.length === 0) {
                                    setConfirmModal({
                                      isOpen: true,
                                      title: "No Patients Selected",
                                      message: "Please select at least one patient from the list below to send this health tip.",
                                      type: 'warning',
                                      onConfirm: () => {}
                                    });
                                    return;
                                  }
                                  if (selectedPatients.length === 1) {
                                    sendMarketingContent(tip.imageUrl, selectedPatients[0], 'tip');
                                  } else {
                                    // For multiple, use general share and let user pick contacts
                                    sendMarketingContent(tip.imageUrl, "", 'tip');
                                  }
                                }}
                                className="p-2 bg-white text-emerald-600 rounded-lg shadow-lg hover:scale-110 transition-transform"
                                title="Send to Selected"
                              >
                                <Send size={16} />
                              </button>
                              <button 
                                onClick={() => {
                                  setConfirmModal({
                                    isOpen: true,
                                    title: "Send to All",
                                    message: "Send to ALL patients?",
                                    type: 'info',
                                    onConfirm: () => {
                                      // Use general share and let user pick contacts in WhatsApp
                                      sendMarketingContent(tip.imageUrl, "", 'tip');
                                      setConfirmModal({ ...confirmModal, isOpen: false });
                                    }
                                  });
                                }}
                                className="p-2 bg-white text-green-600 rounded-lg shadow-lg hover:scale-110 transition-transform"
                                title="Send to All"
                              >
                                <Users size={16} />
                              </button>
                              <button 
                                onClick={() => firebaseService.deleteDocument('health_tips', tip.id)}
                                className="p-2 bg-white text-red-600 rounded-lg shadow-lg hover:scale-110 transition-transform"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                        {healthTips.length === 0 && (
                          <div className="col-span-full py-12 text-center bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                            <Activity size={32} className="mx-auto text-gray-300 mb-2" />
                            <p className="text-gray-400 text-xs font-bold">No tips in gallery</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Tip Title</label>
                        <input 
                          type="text" 
                          value={tipEditor.title}
                          onChange={(e) => setTipEditor({ ...tipEditor, title: e.target.value })}
                          className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-emerald-600/20"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Tip Content</label>
                        <textarea 
                          value={tipEditor.content}
                          onChange={(e) => setTipEditor({ ...tipEditor, content: e.target.value })}
                          className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold outline-hidden focus:ring-2 focus:ring-emerald-600/20 min-h-[120px]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Background Color 1</label>
                          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-2xl">
                            <input 
                              type="color" 
                              value={tipEditor.bgColor1}
                              onChange={(e) => setTipEditor({ ...tipEditor, bgColor1: e.target.value })}
                              className="w-10 h-10 border-none rounded-xl cursor-pointer"
                            />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">{tipEditor.bgColor1}</span>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Background Color 2</label>
                          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-2xl">
                            <input 
                              type="color" 
                              value={tipEditor.bgColor2}
                              onChange={(e) => setTipEditor({ ...tipEditor, bgColor2: e.target.value })}
                              className="w-10 h-10 border-none rounded-xl cursor-pointer"
                            />
                            <span className="text-[10px] font-bold text-gray-500 uppercase">{tipEditor.bgColor2}</span>
                          </div>
                        </div>
                      </div>

                      <button 
                        onClick={handleCreateHealthTip}
                        className="w-full bg-emerald-600 text-white font-extrabold py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 hover:bg-emerald-700 transition-all"
                      >
                        Create & Save Tip <Plus size={18} />
                      </button>
                    </div>
                  )}

                  {/* Patient Selection */}
                  <div className="border-t border-gray-100 pt-6">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="text-sm font-black text-gray-900 uppercase">Select Patients ({selectedPatients.length})</h4>
                      <button 
                        onClick={() => setSelectedPatients(selectedPatients.length === allPatients.length ? [] : allPatients.map(p => p.phone))}
                        className="text-emerald-600 text-xs font-black hover:underline"
                      >
                        {selectedPatients.length === allPatients.length ? "Deselect All" : "Select All"}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                      {allPatients.map((patient, index) => (
                        <label key={`${patient.phone}-${index}`} className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                          selectedPatients.includes(patient.phone) ? "bg-emerald-50 border-emerald-200" : "bg-white border-gray-100 hover:border-gray-200"
                        }`}>
                          <div className="flex items-center gap-3">
                            <input 
                              type="checkbox" 
                              checked={selectedPatients.includes(patient.phone)}
                              onChange={() => {
                                if (selectedPatients.includes(patient.phone)) {
                                  setSelectedPatients(selectedPatients.filter(p => p !== patient.phone));
                                } else {
                                  setSelectedPatients([...selectedPatients, patient.phone]);
                                }
                              }}
                              className="w-4 h-4 rounded-sm border-gray-300 text-emerald-600 focus:ring-emerald-500"
                            />
                            <div>
                              <p className="text-xs font-black text-gray-900">{patient.name}</p>
                              <p className="text-[10px] text-gray-400 font-bold">{patient.phone}</p>
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Geo Campaign Modal */}
        <AnimatePresence>
          {showGeoCampaignModal && (
            <motion.div 
              key="geo-modal-wrapper"
              className="fixed inset-0 z-[110] flex items-center justify-center p-4"
            >
              <motion.div 
                key="geo-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowGeoCampaignModal(false)}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              />
              <motion.div
                key="geo-modal-content"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-lg rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="bg-orange-600 p-6 text-white flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                      <MapPin size={20} />
                    </div>
                    <div>
                      <h3 className="text-xl font-extrabold">Geo Campaign</h3>
                      <p className="text-white/70 text-xs font-bold">Target Patients by Area</p>
                    </div>
                  </div>
                  <button onClick={() => setShowGeoCampaignModal(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleGeoCampaignSubmit} className="p-6 space-y-6 overflow-y-auto no-scrollbar">
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Target Area / City</label>
                      <div className="relative">
                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                          required
                          type="text" 
                          placeholder="e.g. Pune, Mumbai, Local Area"
                          value={geoCampaignForm.targetArea}
                          onChange={(e) => setGeoCampaignForm({ ...geoCampaignForm, targetArea: e.target.value })}
                          className="w-full bg-gray-50 border-none rounded-2xl pl-12 pr-4 py-4 text-sm font-bold outline-hidden focus:ring-2 focus:ring-orange-500/20"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400 font-bold ml-2">
                        Patients in this area: {allPatients.filter(p => p.area?.toLowerCase().includes(geoCampaignForm.targetArea.toLowerCase())).length} 
                        {allPatients.filter(p => p.area?.toLowerCase().includes(geoCampaignForm.targetArea.toLowerCase()) && p.phone).length > 0 && 
                          ` (${allPatients.filter(p => p.area?.toLowerCase().includes(geoCampaignForm.targetArea.toLowerCase()) && p.phone).length} with phone numbers)`
                        }
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase ml-2">Campaign Message</label>
                      <textarea 
                        required
                        rows={5}
                        placeholder="Type your marketing message here..."
                        value={geoCampaignForm.message}
                        onChange={(e) => setGeoCampaignForm({ ...geoCampaignForm, message: e.target.value })}
                        className="w-full bg-gray-50 border-none rounded-2xl px-4 py-4 text-sm font-bold outline-hidden focus:ring-2 focus:ring-orange-500/20 resize-none"
                      />
                    </div>
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-orange-600 text-white font-extrabold py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 hover:bg-orange-700 transition-all"
                  >
                    Launch Campaign <Send size={18} />
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* End of Day Summary Modal */}
        <AnimatePresence>
          {showEndDayModal && (
            <motion.div 
              key="end-day-modal-wrapper"
              className="fixed inset-0 z-[110] flex items-center justify-center p-4"
            >
              <motion.div 
                key="end-day-modal-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowEndDayModal(false)}
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              />
              <motion.div
                key="end-day-modal-content"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl relative overflow-hidden flex flex-col max-h-[90vh]"
              >
                <div className="bg-green-600 p-6 text-white flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-extrabold">End of Day Summary</h3>
                    <p className="text-white/70 text-xs font-bold mt-1">{formatISTDate(new Date())}</p>
                  </div>
                  <button onClick={() => setShowEndDayModal(false)} className="p-2 bg-white/10 rounded-full hover:bg-white/20">
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto no-scrollbar space-y-6">
                  {/* Summary Stats */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-gray-50 p-4 rounded-2xl">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Total Patients</p>
                      <p className="text-xl font-black text-gray-900">{todayFinance.patientCount}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-2xl">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Cash</p>
                      <p className="text-xl font-black text-green-600">₹{todayFinance.cash}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-2xl">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">PhonePe</p>
                      <p className="text-xl font-black text-purple-600">₹{todayFinance.phonePe}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-2xl">
                      <p className="text-[10px] font-extrabold text-gray-400 uppercase">Credit</p>
                      <p className="text-xl font-black text-red-600">₹{todayFinance.credit}</p>
                    </div>
                  </div>

                  {/* Patient List */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Patient Details</h4>
                    <div className="bg-gray-50 rounded-2xl overflow-hidden border border-gray-100">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-gray-100/50">
                            <th className="px-4 py-3 text-[10px] font-black text-gray-500 uppercase">Patient Name</th>
                            <th className="px-4 py-3 text-[10px] font-black text-gray-500 uppercase">Payment Mode</th>
                            <th className="px-4 py-3 text-[10px] font-black text-gray-500 uppercase text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {todayTransactions.map((item, idx) => {
                            return (
                              <tr key={idx}>
                                <td className="px-4 py-3 text-xs font-bold text-gray-900">
                                  {item.name}
                                  <span className="ml-2 text-[8px] text-gray-400 uppercase tracking-tighter">{item.type}</span>
                                </td>
                                <td className="px-4 py-3">
                                  {item.type === 'OPD' ? (
                                    <div className="flex flex-wrap gap-1">
                                      {item.cash > 0 && <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-green-50 text-green-600 uppercase">C: ₹{item.cash}</span>}
                                      {item.phonepe > 0 && <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-purple-50 text-purple-600 uppercase">P: ₹{item.phonepe}</span>}
                                      {item.credit > 0 && <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-red-50 text-red-600 uppercase">Cr: ₹{item.credit}</span>}
                                      {item.cash === 0 && item.phonepe === 0 && item.credit === 0 && <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-gray-50 text-gray-400 uppercase">Pending</span>}
                                    </div>
                                  ) : (
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                                      item.mode === 'cash' ? 'bg-green-100 text-green-600' :
                                      item.mode === 'phonepe' ? 'bg-purple-100 text-purple-600' :
                                      'bg-red-100 text-red-600'
                                    }`}>
                                      {item.mode}
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-xs font-black text-gray-900 text-right">
                                  ₹{item.amount || 0}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Total Calculation */}
                  <div className="bg-[#005f73] p-6 rounded-3xl text-white">
                    <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-4">
                      <span className="text-sm font-bold text-white/70">Total Collection (Cash + PhonePe)</span>
                      <span className="text-2xl font-black">₹{todayFinance.cash + todayFinance.phonePe}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-white/70">Total Day Value (Inc. Credit)</span>
                      <span className="text-xl font-black">₹{todayFinance.totalBill}</span>
                    </div>
                  </div>
                </div>

                <div className="p-6 bg-gray-50 border-t border-gray-100 flex gap-3">
                  <button 
                    onClick={() => setShowEndDayModal(false)}
                    className="flex-1 bg-white border border-gray-200 text-gray-700 font-bold py-4 rounded-2xl shadow-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleEndDay}
                    disabled={dailySummaries.some(s => s.date === formatISTDate(new Date()) && s.isClosed)}
                    className="flex-2 bg-green-600 text-white font-black py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {dailySummaries.some(s => s.date === formatISTDate(new Date()) && s.isClosed) ? (
                      <>Day Already Closed <CheckCircle2 size={20} /></>
                    ) : (
                      <>Close & Save Day <ArrowRight size={20} /></>
                    )}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
    </div>
  </div>
);
}
