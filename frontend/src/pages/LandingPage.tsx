import Navbar from '../components/landing/Navbar';
import Hero from '../components/landing/Hero';
import {
  Overview,
  Features,
  MultiSchool,
  UserRoles,
  HowItWorks,
  WhyChoose,
  DashboardPreview,
  BuiltForInstitutions,
  SecurityPrivacy,
  FAQ,
  FinalCTA,
} from '../components/landing/LandingSections';
import ClientReviews from '../components/landing/ClientReviews';
import Pricing from '../components/landing/Pricing';
import Footer from '../components/landing/Footer';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white text-[#12151C] font-sans selection:bg-[#0077F5] selection:text-white">
      <Navbar />
      <Hero />
      <Overview />
      <Features />
      <MultiSchool />
      <UserRoles />
      <HowItWorks />
      <WhyChoose />
      <DashboardPreview />
      <BuiltForInstitutions />
      <SecurityPrivacy />
      <ClientReviews />
      <FAQ />
      <FinalCTA />
      <Pricing />
      <Footer />
    </main>
  );
}
