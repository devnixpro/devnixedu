import { useNavigate } from 'react-router-dom';
import { usePortalStore } from '../../lib/portalStore';

export default function Pricing() {
  const navigate = useNavigate();
  const { state } = usePortalStore();

  const plans = (state.pricingPlans || []).filter((p) => p.active !== false);

  return (
    <section id="pricing" className="py-20 bg-white border-t border-gray-200 text-[#12151C]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl font-extrabold tracking-tight text-[#12151C]">
            Flexible Pricing for Every School
          </h2>
          <p className="text-gray-600 text-sm mt-2 font-medium">
            Simple plans with no hidden setup fees.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="max-w-xl mx-auto bg-gray-50 border border-gray-200 rounded-3xl p-8 text-center space-y-4">
            <h3 className="text-lg font-bold text-[#12151C]">Custom Institutional Plans</h3>
            <p className="text-xs sm:text-sm text-gray-600">
              Pricing plans managed by Super Admin will appear here automatically. Contact our team for onboarding.
            </p>
            <button
              type="button"
              onClick={() => navigate('/contact-us')}
              className="px-6 py-3 bg-[#0077F5] hover:bg-blue-600 text-white font-bold rounded-xl text-xs transition"
            >
              Request Custom Quote
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`bg-white p-8 rounded-3xl flex flex-col justify-between relative ${
                  plan.popular
                    ? 'border-2 border-[#0077F5] shadow-xl'
                    : 'border border-gray-200 shadow-sm'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#0077F5] text-white text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                    Most Popular
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-[#12151C]">{plan.name}</h3>
                  <div
                    className={`text-3xl font-extrabold mt-4 mb-2 ${
                      plan.popular ? 'text-[#0077F5]' : 'text-gray-900'
                    }`}
                  >
                    {Number(plan.monthlyPrice || 0) > 0
                      ? `Rs. ${Number(plan.monthlyPrice).toLocaleString()}`
                      : 'Custom'}
                    {Number(plan.monthlyPrice || 0) > 0 && (
                      <span className="text-xs text-gray-500 font-normal"> /month</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mb-6">
                    {plan.tagline ||
                      (plan.studentCap ? `Up to ${Number(plan.studentCap).toLocaleString()} Students` : 'Multi-Campus Ready')}
                  </p>
                  <ul className="space-y-3 text-xs text-gray-600 font-medium">
                    {(plan.features || []).map((feat: string, idx: number) => (
                      <li key={idx} className="flex items-center gap-2">
                        ✓ {feat}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className={`w-full py-3 mt-8 font-bold rounded-xl text-xs transition ${
                    plan.popular
                      ? 'bg-[#0077F5] hover:bg-blue-600 text-white shadow-md'
                      : 'bg-gray-100 hover:bg-gray-200 text-[#12151C]'
                  }`}
                >
                  Get Started Now
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
