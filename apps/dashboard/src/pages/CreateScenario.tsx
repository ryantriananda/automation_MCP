import { useState } from 'react';
import { api } from '../services/api';
import { useNavigate } from 'react-router-dom';

function CreateScenario() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [naturalLanguage, setNaturalLanguage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.createScenario({ name, description, naturalLanguage });
      alert('Scenario created successfully! 🎉');
      navigate('/scenarios');
    } catch (error) {
      console.error('Failed to create scenario', error);
      alert('Failed to create scenario');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-slate-800">Create Test Scenario</h2>
        <p className="text-slate-500 mt-1">Write tests in natural language, AI will handle the rest</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="card space-y-6">
            {/* Test Name */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Test Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Login Functionality Test"
                className="input-field"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of what this test does"
                className="input-field"
              />
            </div>

            {/* Natural Language Input */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Test Scenario (Natural Language)
              </label>
              <textarea
                value={naturalLanguage}
                onChange={(e) => setNaturalLanguage(e.target.value)}
                placeholder={`Test login ke aplikasi
1. buka halaman /login
2. isi username dengan admin
3. isi password dengan admin123
4. klik tombol login
5. pastikan dashboard muncul`}
                className="textarea-field h-64"
                required
              />
            </div>

            {/* Submit Button */}
            <div className="flex items-center justify-end space-x-4 pt-4">
              <button
                type="button"
                onClick={() => navigate('/scenarios')}
                className="px-6 py-3 text-slate-600 hover:text-slate-800 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary flex items-center space-x-2 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                    <span>Creating...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <span>Create Scenario</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Tips Sidebar */}
        <div className="space-y-6">
          <div className="card bg-gradient-to-br from-blue-50 to-purple-50 border-blue-200">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center space-x-2">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <span>Writing Tips</span>
            </h3>
            
            <div className="space-y-4 text-sm">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-green-600 font-bold text-xs">1</span>
                </div>
                <div>
                  <p className="font-medium text-slate-700">Use action keywords</p>
                  <p className="text-slate-500">buka, isi, klik, pastikan</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-green-600 font-bold text-xs">2</span>
                </div>
                <div>
                  <p className="font-medium text-slate-700">Be specific</p>
                  <p className="text-slate-500">Use exact field names and values</p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-green-600 font-bold text-xs">3</span>
                </div>
                <div>
                  <p className="font-medium text-slate-700">Add assertions</p>
                  <p className="text-slate-500">End with validation steps</p>
                </div>
              </div>
            </div>
          </div>

          {/* Example */}
          <div className="card">
            <h3 className="font-bold text-slate-800 mb-4">Example</h3>
            <div className="bg-slate-50 rounded-lg p-4 text-sm font-mono text-slate-600">
              <p className="text-blue-600 font-semibold mb-2">Test Registration</p>
              <p>1. buka halaman /register</p>
              <p>2. isi nama dengan John Doe</p>
              <p>3. isi email dengan john@email.com</p>
              <p>4. isi password dengan pass123</p>
              <p>5. klik tombol register</p>
              <p>6. pastikan success message</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CreateScenario;