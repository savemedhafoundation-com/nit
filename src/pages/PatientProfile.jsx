import { useOutletContext } from 'react-router-dom';

export default function PatientProfile() {
  const { profile } = useOutletContext();
  const patient = profile.patient;
  return <section className="rounded-2xl bg-white p-6 shadow-sm">
    <h2 className="text-xl font-semibold">My patient record</h2>
    <dl className="mt-5 grid gap-5 sm:grid-cols-2">
      {Object.entries({ 'Patient ID': patient.patientCode, Name: patient.name, Email: patient.email, Phone: patient.phone || 'Not provided', 'Date of birth': patient.dateOfBirth || 'Not provided', Sex: patient.sex === 'unknown' ? 'Not provided' : patient.sex }).map(([label, value]) => <div key={label}><dt className="text-sm text-slate-500">{label}</dt><dd className="break-words font-medium">{value}</dd></div>)}
    </dl>
    <p className="mt-6 text-sm text-slate-600">Your Patient ID stays the same across visits. Contact your care team to review or correct your registration details.</p>
  </section>;
}
