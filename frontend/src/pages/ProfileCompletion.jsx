import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import useAuthStore from "../store/authStore";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL;

const ProfileCompletion = () => {
  const { token, user, fetchUser } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const editMode = location.state?.editMode || false;

  const [universities, setUniversities] = useState([]);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    university_id: "",
    roll_number: "",
    department: "",
    semester: "",
  });

  const [profilePhoto, setProfilePhoto] = useState(null);
  const [studentId, setStudentId] = useState(null);

  const [profilePreview, setProfilePreview] = useState("");
  const [idPreview, setIdPreview] = useState("");

  const [loading, setLoading] = useState(false);
  const completion = [
    form.name,
    form.phone,
    form.address,
    form.university_id,
    form.roll_number,
    form.department,
    form.semester,
  ].filter(Boolean).length;
  const completionPercent = Math.round((completion / 7) * 100);


  // Load universities
  useEffect(() => {
    const fetchUniversities = async () => {
      try {
        const res = await axios.get(`${API_URL}/api/universities`);
        setUniversities(res.data);
      } catch (error) {
        console.error(error);
      }
    };

    fetchUniversities();
  }, []);

  // Prefill existing user data
  useEffect(() => {
    if (!user) return;

    setForm({
      name: user.name || "",
      phone: user.phone || "",
      address: user.address || "",
      university_id: user.university_id || "",
      roll_number: user.roll_number || "",
      department: user.department || "",
      semester: user.semester || "",
    });

    if (user.profile_photo) {
      setProfilePreview(user.profile_photo);
    }

    if (user.student_id_card) {
      setIdPreview(user.student_id_card);
    }
  }, [user]);

  const handleInput = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleProfilePhoto = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return alert("Only image files allowed.");
    }

    if (file.size > 5 * 1024 * 1024) {
      return alert("File size must be under 5MB.");
    }

    setProfilePhoto(file);
    setProfilePreview(URL.createObjectURL(file));
  };

  const handleStudentId = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      return alert("Only image files allowed.");
    }

    if (file.size > 5 * 1024 * 1024) {
      return alert("File size must be under 5MB.");
    }

    setStudentId(file);
    setIdPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const formData = new FormData();

      Object.keys(form).forEach((key) => {
        formData.append(key, form[key]);
      });

      if (profilePhoto) {
        formData.append("profile_photo", profilePhoto);
      }

      if (studentId && !editMode) {
        formData.append("student_id_card", studentId);
      }
      if (editMode && studentId) {
        const idForm = new FormData();
        idForm.append("student_id_card", studentId);

        await axios.put(`${API_URL}/api/users/student-id`, idForm, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }

      await axios({
        method: editMode ? "put" : "post",
        url: editMode
          ? `${API_URL}/api/users/profile`
          : `${API_URL}/api/auth/complete-profile`,
        data: formData,
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      await fetchUser();

      navigate("/profile");
    } catch (error) {
      console.error(error);
      alert(
        error.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen pt-24 bg-background text-white px-4 md:px-8 pb-12">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-3 gap-8">
        {/* LEFT */}
        <div className="space-y-6">
          <div className="p-6 rounded-3xl border border-white/10 bg-white/5">
            <h2 className="font-bold mb-5 text-lg">Completion Status</h2>

            <div className="w-full h-3 rounded-full bg-white/10 overflow-hidden mb-5">
              <div
                className="h-full bg-primary transition-all duration-500"
                style={{ width: `${completionPercent}%` }}
              />
            </div>

            <div className="space-y-3 text-sm">
              <p>✓ Account Created</p>
              <p>✓ Email Verified</p>
              <p>✓ Personal Details</p>
              <p>✓ Academic Details</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl border border-primary/20 bg-primary/10">
            <h2 className="font-bold mb-4">Verification Rules</h2>

            <ul className="space-y-3 text-sm text-white/70">
              <li>Upload clear face photo</li>
              <li>Upload valid student ID</li>
              <li>Name must match institution</li>
              <li>Files under 5MB</li>
            </ul>
          </div>
        </div>

        {/* RIGHT */}
        <div className="lg:col-span-2 p-6 md:p-8 rounded-3xl border border-white/10 bg-white/5">
          <h1 className="text-3xl font-bold mb-2">
            {editMode ? "Edit Profile" : "Complete Your Profile"}
          </h1>

          <p className="text-white/60 mb-8 text-sm">
            Update and verify your student details.
          </p>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Personal */}
            <div>
              <h2 className="text-lg font-bold mb-5">Personal Information</h2>

              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <label className="block mb-2 text-sm">Profile Photo</label>

                  <label className="w-32 h-32 rounded-2xl border border-dashed border-white/20 flex items-center justify-center cursor-pointer overflow-hidden">
                    {profilePreview ? (
                      <img
                        src={profilePreview}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>Upload</span>
                    )}

                    <input type="file" hidden onChange={handleProfilePhoto} />
                  </label>
                </div>

                <div className="md:col-span-2 grid md:grid-cols-2 gap-4">
                  <input
                    type="text"
                    name="name"
                    value={form.name}
                    onChange={handleInput}
                    placeholder="Full Name"
                    className="p-4 rounded-xl bg-white/5"
                    required
                  />

                  <input
                    disabled
                    value={user?.email || ""}
                    className="p-4 rounded-xl bg-white/10"
                  />

                  <input
                    type="text"
                    name="phone"
                    value={form.phone}
                    onChange={handleInput}
                    placeholder="Phone Number"
                    className="p-4 rounded-xl bg-white/5"
                  />

                  <input
                    type="text"
                    name="address"
                    value={form.address}
                    onChange={handleInput}
                    placeholder="Address"
                    className="p-4 rounded-xl bg-white/5"
                  />
                </div>
              </div>
            </div>

            {/* Academic */}
            <div>
              <h2 className="text-lg font-bold mb-5">Academic Credentials</h2>

              <div className="grid md:grid-cols-2 gap-4">
                <select
                  name="university_id"
                  value={form.university_id}
                  onChange={handleInput}
                  className="p-4 rounded-xl bg-white/5"
                >
                  <option value="">Select University</option>

                  {universities.map((uni) => (
                    <option key={uni.id} value={uni.id}>
                      {uni.name}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  name="roll_number"
                  value={form.roll_number}
                  onChange={handleInput}
                  placeholder="Roll Number"
                  className="p-4 rounded-xl bg-white/5"
                />

                <input
                  type="text"
                  name="department"
                  value={form.department}
                  onChange={handleInput}
                  placeholder="Department"
                  className="p-4 rounded-xl bg-white/5"
                />

                <select
                  name="semester"
                  value={form.semester}
                  onChange={handleInput}
                  className="p-4 rounded-xl bg-white/5"
                >
                  <option value="">Current Semester</option>

                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Student ID */}
            <div>
              <h2 className="text-lg font-bold mb-5">Student Verification</h2>

              <label className="w-full min-h-[250px] border border-dashed border-white/20 rounded-3xl flex flex-col items-center justify-center cursor-pointer p-6 overflow-hidden">
                {idPreview ? (
                  <img
                    src={idPreview}
                    alt=""
                    className="max-h-56 rounded-2xl object-cover"
                  />
                ) : (
                  <>
                    <p className="text-lg mb-2">Upload Student ID Card</p>
                    <p className="text-sm text-white/60">Click to browse</p>
                  </>
                )}

                <input type="file" hidden onChange={handleStudentId} />
              </label>
            </div>

            {/* Buttons */}
            <div className="flex flex-col md:flex-row gap-4 justify-end">
              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="px-8 py-4 rounded-xl bg-white/10"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={loading}
                className="px-8 py-4 rounded-xl bg-primary font-bold"
              >
                {loading
                  ? "Saving..."
                  : editMode
                    ? "Update Profile"
                    : "Submit Verification"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileCompletion;
