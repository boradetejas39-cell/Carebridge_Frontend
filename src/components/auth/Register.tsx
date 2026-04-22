import React, { useState } from "react";
import { ShieldAlert, User, Lock, ArrowRight, Hospital, MapPin, Phone, FileText, GraduationCap, Stethoscope, Mail, CheckCircle, Smartphone, Users, Hash } from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { firebaseService } from "../../services/apiService";

interface RegisterProps {
  onLogin?: (user: any) => void;
}

export default function Register({ onLogin }: RegisterProps) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    role: "patient",
    name: "",
    city: "",
    // Extra details
    email: "",
    address: "",
    helpline: "",
    doctor_name: "",
    qualification: "",
    reg_no: "",
    contact_no: "",
    age: "",
    degree: ""
  });

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    setError("");

    const payload = {
      username: formData.username,
      password: formData.password,
      role: formData.role,
      name: formData.name,
      city: formData.city,
      details: {
        email: formData.email,
        address: formData.address,
        helpline: formData.helpline,
        doctor_name: formData.doctor_name,
        qualification: formData.qualification,
        reg_no: formData.reg_no,
        contact_no: formData.contact_no,
        age: Number(formData.age) || 0,
        degree: formData.degree
      }
    };

    try {
      const result = await firebaseService.register(payload);
      if (result.success) {
        if (formData.role === 'patient') {
          if (onLogin && result.user) onLogin(result.user);
        } else {
          alert("Registration successful! Please wait for admin approval.");
          navigate("/login");
        }
      } else {
        setError(result.message || "Registration failed");
      }
    } catch (err) {
      setError("Connection error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F5F7FA] p-4 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0">
        <span className="text-[15vw] font-extrabold text-[#005f73]/5 rotate-[-15deg] whitespace-nowrap select-none">
          Carebridge+
        </span>
      </div>

      <div className="bg-white p-10 rounded-3xl shadow-2xl w-full max-w-2xl relative z-10 border border-gray-100">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-black text-gray-900 italic">
            Join Carebridge<span className="text-[#99CC00]">+</span>
          </h1>
          <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-2 px-12">
            Create your account to start managing health data effectively
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-500 p-4 rounded-2xl text-sm font-bold border border-red-100 mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-6">
          {step === 1 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 block">Choose Your Role</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: 'patient', label: 'Patient', icon: User },
                    { id: 'clinic', label: 'Clinic', icon: Stethoscope },
                    { id: 'hospital', label: 'Hospital', icon: Hospital }
                  ].map((role) => (
                    <button
                      key={role.id}
                      type="button"
                      onClick={() => setFormData({...formData, role: role.id})}
                      className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${
                        formData.role === role.id 
                          ? "border-[#005f73] bg-[#005f73]/5 text-[#005f73]" 
                          : "border-gray-100 bg-gray-50 text-gray-400 hover:border-gray-200"
                      }`}
                    >
                      <role.icon size={24} />
                      <span className="text-[10px] font-black uppercase">{role.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="USERNAME"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-[#005f73]/20"
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value.toUpperCase()})}
                  required
                />
              </div>

              <div className="relative">
                <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="FULL NAME"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-[#005f73]/20"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="password"
                  placeholder="PASSWORD"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-[#005f73]/20"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  required
                />
              </div>

              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="password"
                  placeholder="CONFIRM PASSWORD"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-[#005f73]/20"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                  required
                />
              </div>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="md:col-span-2 w-full bg-[#005f73] text-white font-extrabold py-4 rounded-2xl shadow-lg hover:opacity-90 flex items-center justify-center gap-2"
              >
                NEXT STEP <ArrowRight size={20} />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative md:col-span-2">
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="CITY"
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm focus:ring-2 focus:ring-[#005f73]/20"
                  value={formData.city}
                  onChange={(e) => setFormData({...formData, city: e.target.value})}
                  required
                />
              </div>

              {formData.role === 'hospital' && (
                <>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="HELPLINE"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm"
                      value={formData.helpline}
                      onChange={(e) => setFormData({...formData, helpline: e.target.value})}
                      required
                    />
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="email"
                      placeholder="EMAIL"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      required
                    />
                  </div>
                  <div className="relative md:col-span-2">
                    <MapPin className="absolute left-4 top-4 text-gray-400" size={18} />
                    <textarea
                      placeholder="FULL ADDRESS"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm min-h-[100px]"
                      value={formData.address}
                      onChange={(e) => setFormData({...formData, address: e.target.value})}
                      required
                    />
                  </div>
                </>
              )}

              {formData.role === 'clinic' && (
                <>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="DOCTOR NAME"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm"
                      value={formData.doctor_name}
                      onChange={(e) => setFormData({...formData, doctor_name: e.target.value})}
                      required
                    />
                  </div>
                  <div className="relative">
                    <GraduationCap className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="QUALIFICATION"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm"
                      value={formData.qualification}
                      onChange={(e) => setFormData({...formData, qualification: e.target.value})}
                      required
                    />
                  </div>
                  <div className="relative">
                    <Hash className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="REG NO"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm"
                      value={formData.reg_no}
                      onChange={(e) => setFormData({...formData, reg_no: e.target.value})}
                      required
                    />
                  </div>
                  <div className="relative">
                    <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="CONTACT NO"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm"
                      value={formData.contact_no}
                      onChange={(e) => setFormData({...formData, contact_no: e.target.value})}
                      required
                    />
                  </div>
                </>
              )}

              {formData.role === 'patient' && (
                <>
                  <div className="relative">
                    <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="number"
                      placeholder="AGE"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm"
                      value={formData.age}
                      onChange={(e) => setFormData({...formData, age: e.target.value})}
                      required
                    />
                  </div>
                  <div className="relative">
                    <Smartphone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="CONTACT NO"
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border-none rounded-2xl font-bold text-sm"
                      value={formData.contact_no}
                      onChange={(e) => setFormData({...formData, contact_no: e.target.value})}
                      required
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3 md:col-span-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 bg-gray-100 text-gray-500 font-extrabold py-4 rounded-2xl hover:bg-gray-200 transition-all"
                >
                  BACK
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-[2] bg-linear-to-r from-[#005f73] to-[#0a9396] text-white font-extrabold py-4 rounded-2xl shadow-lg hover:opacity-90 disabled:opacity-50"
                >
                  {loading ? "REGISTERING..." : "COMPLETE REGISTRATION"}
                </button>
              </div>
            </div>
          )}
        </form>

        <p className="text-center text-gray-400 font-bold text-xs mt-8">
          Already have an account? <Link to="/login" className="text-[#0a9396] hover:underline">Login here</Link>
        </p>
      </div>
    </div>
  );
}
