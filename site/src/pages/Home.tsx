import SEO from '../components/seo/SEO';
import Hero from '../components/landing/Hero';
import Features from '../components/landing/Features';
import HowItWorks from '../components/landing/HowItWorks';
import CTA from '../components/landing/CTA';

export default function Home() {
  return (
    <>
      <SEO
        title="OkayDoIt - Your AI That Actually Does Things"
        description="Just text what you want. OkayDoIt handles your email, calendar, documents, and tasks automatically. No apps. No commands. Just conversation."
        canonical="/"
      />
      <Hero />
      <Features />
      <HowItWorks />
      <CTA />
    </>
  );
}
