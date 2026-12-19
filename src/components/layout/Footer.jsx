import { Link } from 'react-router-dom'
import { Mail, Phone, MapPin, HelpCircle, FileText, Shield, Cookie } from 'lucide-react'
import { Logo } from './Header'

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-navy-100 bg-white">
      <div className="container-app grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-navy-500">
            Discover comfortable stays and professional training venues, all in one place. Verified properties, trusted partners, seamless bookings.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-navy-900">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm text-navy-500">
            <li><Link className="hover:text-navy-900" to="/mens-pg">Men's PG</Link></li>
            <li><Link className="hover:text-navy-900" to="/womens-pg">Women's PG</Link></li>
            <li><Link className="hover:text-navy-900" to="/coliving">Co-Living</Link></li>
            <li><Link className="hover:text-navy-900" to="/training-venues">Corporate Training Venues</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-navy-900">Company</h3>
          <ul className="mt-3 space-y-2 text-sm text-navy-500">
            <li><Link className="hover:text-navy-900" to="/about">About Us</Link></li>
            <li><Link className="hover:text-navy-900" to="/partner">Partner With Us</Link></li>
            <li><Link className="hover:text-navy-900" to="/list-property">List Your Property</Link></li>
            <li>
              <span className="inline-flex items-center gap-1.5 hover:text-navy-900"><HelpCircle className="h-3.5 w-3.5" /> FAQs</span>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-navy-900">Contact & Policies</h3>
          <ul className="mt-3 space-y-2 text-sm text-navy-500">
            <li className="flex items-center gap-2"><Mail className="h-4 w-4" /> support@staynest.in</li>
            <li className="flex items-center gap-2"><Phone className="h-4 w-4" /> +91 80000 00000</li>
            <li className="flex items-center gap-2"><MapPin className="h-4 w-4" /> Bengaluru, India</li>
            <li className="flex items-center gap-2"><FileText className="h-4 w-4" /> Terms &amp; Privacy</li>
            <li className="flex items-center gap-2"><Shield className="h-4 w-4" /> Cancellation Policy</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-navy-100 py-5">
        <p className="container-app text-xs text-navy-400">
          © {new Date().getFullYear()} StayNest. Demo platform — sample listings shown are for demonstration. Payments are not yet processed online.
        </p>
      </div>
    </footer>
  )
}
