/**
 * CARE TEAM PAGE — CareTeamPage.jsx
 * =====================================
 * Allows patients to manage BOTH Caregivers AND Doctors in one place.
 */

import { useState, useEffect } from 'react';
import { FiUserPlus, FiClock, FiCheck, FiUsers } from 'react-icons/fi';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { PATIENT_NAV } from '../../config/navItems';
import Button from '../../components/ui/Button';
import { caregiverService } from '../../api/caregiver.service';
import { doctorService } from '../../api/doctor.service';
import toast from 'react-hot-toast';

const CareTeamPage = () => {
  const [team, setTeam] = useState([]);
  const [availableCaregivers, setAvailableCaregivers] = useState([]);
  const [sentRequests, setSentRequests] = useState([]);

  const [myDoctors, setMyDoctors] = useState([]);
  const [availableDoctors, setAvailableDoctors] = useState([]);
  const [doctorRequests, setDoctorRequests] = useState([]);

  const [isFetching, setIsFetching] = useState(true);
  const [tab, setTab] = useState('caregivers');
  const [isAdding, setIsAdding] = useState(false);
  const [isRequesting, setIsRequesting] = useState(null);

  const fetchData = async () => {
    setIsFetching(true);
    try {
      const [teamRes, availRes, reqRes, myDocRes, availDocRes, docReqRes] = await Promise.allSettled([
        caregiverService.getMyTeam(),
        caregiverService.getAvailableCaregivers(),
        caregiverService.getPatientRequests(),
        doctorService.getMyDoctors(),
        doctorService.getAvailableDoctors(),
        doctorService.getMyDoctorRequests(),
      ]);
      if (teamRes.status === 'fulfilled') setTeam(teamRes.value.data || []);
      if (availRes.status === 'fulfilled') setAvailableCaregivers(availRes.value.data || []);
      if (reqRes.status === 'fulfilled') setSentRequests(reqRes.value.data || []);
      if (myDocRes.status === 'fulfilled') setMyDoctors(myDocRes.value.data || []);
      if (availDocRes.status === 'fulfilled') setAvailableDoctors(availDocRes.value.data || []);
      if (docReqRes.status === 'fulfilled') setDoctorRequests(docReqRes.value.data || []);
    } catch {
      toast.error('Failed to load care team data');
    } finally {
      setIsFetching(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRequestCaregiver = async (caregiverId) => {
    setIsRequesting(caregiverId);
    try {
      await caregiverService.requestCaregiver(caregiverId);
      toast.success('Caregiver request sent!');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send request');
    } finally {
      setIsRequesting(null);
    }
  };

  const handleRequestDoctor = async (doctorId) => {
    setIsRequesting(doctorId);
    try {
      await doctorService.requestDoctor(doctorId, 'Please supervise my medication plan.');
      toast.success('Doctor request sent!');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send request');
    } finally {
      setIsRequesting(null);
    }
  };

  const getCgStatus = (id) => sentRequests.find((r) => r.caregiverId?._id === id)?.status || null;
  const getDocStatus = (id) => doctorRequests.find((r) => r.doctorId?._id === id)?.status || null;

  return (
    <DashboardLayout navItems={PATIENT_NAV} title="My Care Team">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="glass-card p-6 bg-gradient-to-r from-rose-50 via-white to-pink-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-ink flex items-center gap-2">
              <FiUsers className="text-rose-500" /> Your Care Team
            </h2>
            <p className="text-ink-muted text-sm mt-1">
              Connect with caregivers and doctors who monitor your adherence and verify prescriptions.
            </p>
          </div>
          <Button onClick={() => setIsAdding(!isAdding)} variant={isAdding ? 'secondary' : 'primary'}>
            <FiUserPlus className="w-4 h-4" /> {isAdding ? 'View My Team' : tab === 'doctors' ? 'Find Doctor' : 'Find Caregiver'}
          </Button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => { setTab('caregivers'); setIsAdding(false); }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
              tab === 'caregivers' ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-ink-soft border-rose-100'
            }`}
          >
            Caregivers ({team.length})
          </button>
          <button
            onClick={() => { setTab('doctors'); setIsAdding(false); }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
              tab === 'doctors' ? 'bg-rose-500 text-white border-rose-500' : 'bg-white text-ink-soft border-rose-100'
            }`}
          >
            Doctors ({myDoctors.length})
          </button>
        </div>

        {isFetching ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500" />
          </div>
        ) : tab === 'caregivers' ? (
          <div className="glass-card p-6">
            <h3 className="text-lg font-bold text-ink mb-4">
              {isAdding ? 'Available Caregivers' : 'My Assigned Caregivers'}
            </h3>
            {(isAdding ? availableCaregivers : team).length === 0 ? (
              <p className="text-ink-muted text-sm">
                {isAdding ? 'No caregivers available right now.' : 'No caregivers assigned yet. Click "Find Caregiver" to connect.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(isAdding ? availableCaregivers : team).map((c) => {
                  const assigned = team.some((t) => t._id === c._id);
                  const status = getCgStatus(c._id);
                  return (
                    <div key={c._id} className="bg-blush-50 border border-rose-100 rounded-2xl p-5 flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 text-white flex items-center justify-center font-bold">
                          {c.firstName?.[0]}{c.lastName?.[0]}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-ink truncate">{c.firstName} {c.lastName}</h4>
                          <p className="text-xs text-ink-muted truncate">{c.email}</p>
                        </div>
                      </div>
                      {isAdding && (
                        assigned ? (
                          <div className="text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl py-2 text-xs font-semibold flex items-center justify-center gap-1">
                            <FiCheck /> Assigned
                          </div>
                        ) : status === 'pending' ? (
                          <div className="text-amber-700 bg-amber-50 border border-amber-200 rounded-xl py-2 text-xs font-semibold flex items-center justify-center gap-1">
                            <FiClock /> Pending
                          </div>
                        ) : (
                          <Button onClick={() => handleRequestCaregiver(c._id)} isLoading={isRequesting === c._id}>
                            Send Request
                          </Button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="glass-card p-6">
            <h3 className="text-lg font-bold text-ink mb-4">
              {isAdding ? 'Available Doctors' : 'My Assigned Doctors'}
            </h3>
            {(isAdding ? availableDoctors : myDoctors).length === 0 ? (
              <p className="text-ink-muted text-sm">
                {isAdding ? 'No doctors available right now.' : 'No doctors assigned yet. Click "Find Doctor" to connect.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(isAdding ? availableDoctors : myDoctors).map((d) => {
                  const assigned = myDoctors.some((t) => t._id === d._id);
                  const status = getDocStatus(d._id);
                  return (
                    <div key={d._id} className="bg-blush-50 border border-rose-100 rounded-2xl p-5 flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-pink-500 to-rose-400 text-white flex items-center justify-center font-bold">
                          Dr
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-ink truncate">Dr. {d.firstName} {d.lastName}</h4>
                          <p className="text-xs text-rose-600 font-medium truncate">{d.speciality || 'General Physician'}</p>
                          <p className="text-xs text-ink-muted truncate">{d.email}</p>
                        </div>
                      </div>
                      {isAdding && (
                        assigned ? (
                          <div className="text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl py-2 text-xs font-semibold flex items-center justify-center gap-1">
                            <FiCheck /> Assigned
                          </div>
                        ) : status === 'pending' ? (
                          <div className="text-amber-700 bg-amber-50 border border-amber-200 rounded-xl py-2 text-xs font-semibold flex items-center justify-center gap-1">
                            <FiClock /> Pending
                          </div>
                        ) : (
                          <Button onClick={() => handleRequestDoctor(d._id)} isLoading={isRequesting === d._id}>
                            Request Supervision
                          </Button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default CareTeamPage;
