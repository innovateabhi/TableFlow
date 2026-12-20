import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ArrowRight, ArrowLeft, Building, Palette, Utensils, QrCode, Users, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { useAuthStore } from '../../stores/authStore';
import api from '../../services/api';
import { TableFlowLogo } from '../../components/common/TableFlowLogo';

export const OnboardingWizardPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeRestaurant } = useAuthStore();
  const [currentStep, setCurrentStep] = useState(1);

  // Step 1: Details
  const [city, setCity] = useState('Gurugram');
  const [state, setState] = useState('Haryana');
  const [cuisine, setCuisine] = useState('North Indian & Mughlai');

  // Step 2: Branding
  const [brandColor, setBrandColor] = useState('#203829');

  // Step 3: Menu item sample
  const [sampleItemName, setSampleItemName] = useState('Signature Paneer Tikka');
  const [sampleItemPrice, setSampleItemPrice] = useState('280');

  // Step 4: Tables
  const [tableCount, setTableCount] = useState('6');

  const handleNext = async () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    } else {
      // Step 6: Go Live
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}
      navigate('/app/dashboard');
    }
  };

  const steps = [
    { num: 1, title: 'Restaurant Details', icon: Building },
    { num: 2, title: 'Branding', icon: Palette },
    { num: 3, title: 'Sample Dish', icon: Utensils },
    { num: 4, title: 'Tables Layout', icon: QrCode },
    { num: 5, title: 'Go Live', icon: Sparkles },
  ];

  return (
    <div className="min-h-screen bg-canvas py-10 px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
      <div className="max-w-xl mx-auto w-full">
        <div className="flex justify-center mb-6">
          <TableFlowLogo variant="light" size="md" showSubtitle={true} />
        </div>

        {/* Step Indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            {steps.map((st) => (
              <div key={st.num} className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                    currentStep >= st.num
                      ? 'bg-forest text-white'
                      : 'bg-white border border-border text-subtext'
                  }`}
                >
                  {currentStep > st.num ? <Check size={14} /> : st.num}
                </div>
                <span className="text-[10px] text-subtext mt-1 hidden sm:block">{st.title}</span>
              </div>
            ))}
          </div>
          <div className="w-full bg-border h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-forest h-full transition-all duration-300"
              style={{ width: `${((currentStep - 1) / (steps.length - 1)) * 100}%` }}
            />
          </div>
        </div>

        {/* Wizard Card */}
        <div className="bg-white rounded-2xl border border-border p-6 sm:p-8 shadow-card">
          {/* Step 1 */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-heading">Step 1: Restaurant Location & Cuisine</h2>
              <p className="text-xs text-subtext">Help customers identify your establishment flavor</p>

              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Cuisine Specialty</label>
                <input
                  type="text"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-heading block mb-1">State</label>
                  <input
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2 */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-heading">Step 2: Brand Styling</h2>
              <p className="text-xs text-subtext">Choose the primary brand theme for your customer QR digital menu</p>

              <div>
                <label className="text-xs font-semibold text-heading block mb-2">Theme Palette</label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { name: 'Forest Green', hex: '#203829' },
                    { name: 'Warm Terracotta', hex: '#B96339' },
                    { name: 'Royal Charcoal', hex: '#1F2937' },
                  ].map((col) => (
                    <button
                      key={col.hex}
                      type="button"
                      onClick={() => setBrandColor(col.hex)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        brandColor === col.hex ? 'border-forest ring-1 ring-forest' : 'border-border'
                      }`}
                    >
                      <div className="w-6 h-6 rounded-md mb-2" style={{ backgroundColor: col.hex }} />
                      <span className="text-xs font-bold block">{col.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 3 */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-heading">Step 3: Add Your First Menu Dish</h2>
              <p className="text-xs text-subtext">You can add unlimited dishes later from the Menu tab</p>

              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Dish Name</label>
                <input
                  type="text"
                  value={sampleItemName}
                  onChange={(e) => setSampleItemName(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Price (₹ INR)</label>
                <input
                  type="number"
                  value={sampleItemPrice}
                  onChange={(e) => setSampleItemPrice(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                />
              </div>
            </div>
          )}

          {/* Step 4 */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-heading">Step 4: Dining Tables Setup</h2>
              <p className="text-xs text-subtext">How many active tables would you like to initialize?</p>

              <div>
                <label className="text-xs font-semibold text-heading block mb-1">Initial Dining Tables</label>
                <select
                  value={tableCount}
                  onChange={(e) => setTableCount(e.target.value)}
                  className="w-full text-xs p-2.5 bg-canvas border border-border rounded-xl"
                >
                  <option value="4">4 Tables (Café / Small Bistro)</option>
                  <option value="8">8 Tables (Medium Casual Dining)</option>
                  <option value="16">16 Tables (Large Dining Hall)</option>
                </select>
                <span className="text-[10px] text-subtext mt-1 block">
                  Unique dynamic QR codes will be auto-generated for each table.
                </span>
              </div>
            </div>
          )}

          {/* Step 5 */}
          {currentStep === 5 && (
            <div className="space-y-4 text-center py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 text-status-success flex items-center justify-center mx-auto mb-2">
                <Sparkles size={28} />
              </div>
              <h2 className="text-xl font-bold text-heading">Your Restaurant is Ready to Go Live!</h2>
              <p className="text-xs text-subtext max-w-sm mx-auto">
                30-Day Free Trial is activated. You can now download print-ready table QR standees and accept live customer orders.
              </p>
            </div>
          )}

          {/* Wizard Buttons */}
          <div className="mt-8 pt-4 border-t border-border flex items-center justify-between">
            {currentStep > 1 && currentStep < 5 ? (
              <button
                type="button"
                onClick={() => setCurrentStep(currentStep - 1)}
                className="flex items-center gap-1 text-xs font-semibold text-subtext hover:text-heading"
              >
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
            ) : <div />}

            <button
              type="button"
              onClick={handleNext}
              className="py-2.5 px-5 bg-forest hover:bg-forest-light text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center gap-1.5"
            >
              <span>{currentStep === 5 ? 'Launch Restaurant Dashboard' : 'Next Step'}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
