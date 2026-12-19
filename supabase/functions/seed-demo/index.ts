// Seed demo data: users, properties, rooms, beds, tenants, rent, bookings,
// venues, availability, inquiry + quotation, notifications.
// Idempotent: re-running refreshes rows instead of duplicating.
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const DEMO_PASSWORD = "StayNest!2026x";

const img = {
  pg1: "https://images.pexels.com/photos/5137980/pexels-photo-5137980.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  pg2: "https://images.pexels.com/photos/4907197/pexels-photo-4907197.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  pg3: "https://images.pexels.com/photos/4907208/pexels-photo-4907208.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  pg4: "https://images.pexels.com/photos/5137986/pexels-photo-5137986.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  room: "https://images.pexels.com/photos/5137982/pexels-photo-5137982.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  co1: "https://images.pexels.com/photos/7651627/pexels-photo-7651627.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  co2: "https://images.pexels.com/photos/6805154/pexels-photo-6805154.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  co3: "https://images.pexels.com/photos/20123842/pexels-photo-20123842.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  v1: "https://images.pexels.com/photos/9300726/pexels-photo-9300726.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  v2: "https://images.pexels.com/photos/7648467/pexels-photo-7648467.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  v3: "https://images.pexels.com/photos/8761313/pexels-photo-8761313.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  v4: "https://images.pexels.com/photos/8761301/pexels-photo-8761301.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
  bld1: "https://images.pexels.com/photos/11631278/pexels-photo-11631278.jpeg?auto=compress&cs=tinysrgb&h=650&w=940",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });
  try {
    const sb = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
    const log: string[] = [];

    async function ensureUser(email: string, meta: Record<string, unknown>, appMetadata: Record<string, unknown> = {}) {
      const { data: list } = await sb.auth.admin.listUsers();
      let user = list?.users?.find((u: { email?: string }) => u.email === email);
      if (user) {
        return user;
      }
      const res = await sb.auth.admin.createUser({ email, password: DEMO_PASSWORD, email_confirm: true, user_metadata: meta, app_metadata: appMetadata });
      if (res.error) throw res.error;
      return res.data.user ?? res.data;
    }

    async function upsert(table: string, match: Record<string, unknown>, values: Record<string, unknown>) {
      const { error } = await sb.from(table).upsert({ ...match, ...values });
      if (error) throw new Error(`${table}: ${error.message}`);
    }

    log.push("users");
    const customer = await ensureUser("customer@staynest.demo", { full_name: "Aarav Sharma", phone: "+91 98765 43210", company_name: "Infotech Solutions", signup_role: "customer" });
    const owner = await ensureUser("owner@staynest.demo", { full_name: "Rajesh Kumar", phone: "+91 98765 11223", signup_role: "pg_owner" });
    const colivingOwner = await ensureUser("coliving@staynest.demo", { full_name: "Priya Nair", phone: "+91 98765 44556", signup_role: "coliving_owner" });
    const hotel = await ensureUser("hotel@staynest.demo", { full_name: "Vikram Mehta", phone: "+91 98765 77889", signup_role: "hotel_partner" });
    const superAdmin = await ensureUser("superadmin@staynest.demo", { full_name: "Super Admin", phone: "+91 90000 00001" }, { role: "super_admin" });
    await ensureUser("corpadmin@staynest.demo", { full_name: "Neha Verma (Corporate Admin)", phone: "+91 90000 00002" }, { role: "corporate_admin" });

    log.push("owners/partners");
    await sb.from("owners").upsert({ user_id: owner.id, business_name: "Kumar Residency Group", contact_email: "owner@staynest.demo", contact_phone: "+91 98765 11223" }, { onConflict: "user_id" });
    await sb.from("owners").upsert({ user_id: colivingOwner.id, business_name: "NestAway Co-Living", contact_email: "coliving@staynest.demo", contact_phone: "+91 98765 44556" }, { onConflict: "user_id" });
    await sb.from("hotel_partners").upsert({ user_id: hotel.id, business_name: "Grand Meridian Hotels", contact_person: "Vikram Mehta", contact_phone: "+91 98765 77889", private_address: "12 Conference Avenue, Bandra Kurla Complex", private_city: "Mumbai", private_locality: "Bandra East" }, { onConflict: "user_id" });
    await sb.from("user_roles").upsert({ user_id: superAdmin.id, role: "super_admin" }, { onConflict: "user_id" });

    const { data: owners } = await sb.from("owners").select("id, user_id");
    const { data: partners } = await sb.from("hotel_partners").select("id, user_id");
    const pgOwner = owners!.find((o: { user_id: string }) => o.user_id === owner.id);
    const clOwner = owners!.find((o: { user_id: string }) => o.user_id === colivingOwner.id);
    const partner = partners!.find((p: { user_id: string }) => p.user_id === hotel.id);

    log.push("properties");
    const properties = [
      { owner_id: pgOwner.id, category: "mens_pg", name: "Kumar Residency — Koramangala", city: "Bengaluru", area: "Koramangala", locality: "5th Block", pincode: "560095", description: "Well-maintained men's PG in the heart of Koramangala. Home-cooked meals three times a day, high-speed Wi-Fi, and walking distance to major tech parks.", amenities: ["Wi-Fi", "AC", "Food Included", "Laundry", "Parking", "CCTV Security", "Housekeeping"], food_included: true, target_audience: "both", min_price: 9000, approval_status: "approved", is_featured: true, rating: 4.6, review_count: 42, full_address: "18, 5th Block, Koramangala, Bengaluru 560095", latitude: 12.9352, longitude: 77.6245 },
      { owner_id: pgOwner.id, category: "womens_pg", name: "Sakhi Women's PG — HSR Layout", city: "Bengaluru", area: "HSR Layout", locality: "Sector 2", pincode: "560102", description: "Safe and comfortable women's PG with 24/7 security, biometric entry, and nutritious meals. Close to HSR tech corridors.", amenities: ["Wi-Fi", "AC", "Food Included", "Laundry", "CCTV Security", "Housekeeping", "Lift"], food_included: true, target_audience: "professionals", min_price: 11000, approval_status: "approved", is_featured: true, rating: 4.8, review_count: 67, full_address: "44, Sector 2, HSR Layout, Bengaluru 560102", latitude: 12.9116, longitude: 77.6389 },
      { owner_id: pgOwner.id, category: "mens_pg", name: "Sai Enclave — Kondapur", city: "Hyderabad", area: "Kondapur", locality: "Botanical Garden Road", pincode: "500084", description: "Affordable men's PG near Botanical Garden Road with single and double sharing rooms, veg meals and daily housekeeping.", amenities: ["Wi-Fi", "Food Included", "Laundry", "Power Backup"], food_included: true, target_audience: "students", min_price: 7500, approval_status: "approved", rating: 4.2, review_count: 18, full_address: "7-2, Botanical Garden Road, Kondapur, Hyderabad 500084", latitude: 17.4615, longitude: 78.3639 },
      { owner_id: pgOwner.id, category: "womens_pg", name: "Shanti Niketan PG — Andheri East", city: "Mumbai", area: "Andheri East", locality: "Saki Naka", pincode: "400072", description: "Bright, airy women's PG minutes from the metro. Includes breakfast and dinner, and a dedicated study lounge.", amenities: ["Wi-Fi", "Laundry", "Food Included", "Reception", "CCTV Security"], food_included: true, target_audience: "both", min_price: 13000, approval_status: "approved", is_featured: true, rating: 4.4, review_count: 51, full_address: "901, Saki Naka, Andheri East, Mumbai 400072", latitude: 19.0785, longitude: 72.8995 },
      { owner_id: clOwner.id, category: "coliving", name: "NestAway Coliving — Indiranagar", city: "Bengaluru", area: "Indiranagar", locality: "100 Feet Road", pincode: "560038", description: "Fully managed co-living with flexible daily, weekly and monthly stays. Coworking lounge, gym access and community events every week.", amenities: ["Wi-Fi", "AC", "Furnished", "Housekeeping", "Laundry", "Lift", "Reception"], food_included: false, target_audience: "professionals", min_price: 1200, approval_status: "approved", is_featured: true, rating: 4.7, review_count: 89, full_address: "221, 100 Feet Road, Indiranagar, Bengaluru 560038", latitude: 12.9719, longitude: 77.6412 },
      { owner_id: clOwner.id, category: "coliving", name: "UrbanNest Coliving — Powai", city: "Mumbai", area: "Powai", locality: "Hiranandani Gardens", pincode: "400076", description: "Lakeside co-living with fully furnished rooms, high-speed internet and a vibrant community of young professionals.", amenities: ["Wi-Fi", "AC", "Furnished", "Housekeeping", "Parking", "Power Backup"], food_included: true, target_audience: "professionals", min_price: 1400, approval_status: "approved", rating: 4.5, review_count: 34, full_address: "C-14, Hiranandani Gardens, Powai, Mumbai 400076", latitude: 19.1176, longitude: 72.906 },
      { owner_id: clOwner.id, category: "coliving", name: "Tribe Coliving — Sector 44", city: "Gurugram", area: "Sector 44", locality: "Near Huda City Centre", pincode: "122003", description: "Premium co-living steps from Cyber City. Designed for working professionals who value community and convenience.", amenities: ["Wi-Fi", "AC", "Furnished", "Housekeeping", "Reception", "CCTV Security"], food_included: false, target_audience: "professionals", min_price: 1500, approval_status: "approved", rating: 4.3, review_count: 27, full_address: "B-9, Sector 44, Gurugram 122003", latitude: 28.4595, longitude: 77.0266 },
      { owner_id: pgOwner.id, category: "mens_pg", name: "Sri Balaji PG (Pending Review)", city: "Pune", area: "Kothrud", locality: "Karve Road", pincode: "411038", description: "Newly furnished men's PG with home-style food, close to Karve Road business district.", amenities: ["Wi-Fi", "Food Included", "Parking"], food_included: true, target_audience: "both", min_price: 8500, approval_status: "pending", rating: 0, review_count: 0, full_address: "31, Karve Road, Kothrud, Pune 411038", latitude: 18.5074, longitude: 73.8077 },
    ];
    const propIds: Record<string, string> = {};
    for (const p of properties) {
      const { data, error } = await sb.from("properties").upsert(p).select("id").maybeSingle();
      if (error) throw new Error(`properties: ${error.message}`);
      propIds[p.name] = data!.id;
    }

    log.push("images");
    const imageRows: unknown[] = [];
    for (const [name, id] of Object.entries(propIds)) {
      const gallery = name.includes("Coliving") ? [img.co1, img.co2, img.co3] : [img.pg1, img.pg2, img.bld1];
      gallery.forEach((u, i) => imageRows.push({ property_id: id, url: u, sort_order: i }));
    }
    await sb.from("property_images").upsert(imageRows);

    log.push("rooms/beds");
    const roomDefs: Record<string, Array<Record<string, unknown>>> = {
      "Kumar Residency — Koramangala": [
        { room_number: "101", room_type: "double", sharing_capacity: 2, total_beds: 2, monthly_rent: 12000, has_ac: true },
        { room_number: "102", room_type: "triple", sharing_capacity: 3, total_beds: 3, monthly_rent: 9000, has_ac: false },
        { room_number: "201", room_type: "single", sharing_capacity: 1, total_beds: 1, monthly_rent: 16000, has_ac: true },
      ],
      "Sakhi Women's PG — HSR Layout": [
        { room_number: "101", room_type: "double", sharing_capacity: 2, total_beds: 2, monthly_rent: 14000, has_ac: true },
        { room_number: "102", room_type: "triple", sharing_capacity: 3, total_beds: 3, monthly_rent: 11000, has_ac: true },
        { room_number: "201", room_type: "single", sharing_capacity: 1, total_beds: 1, monthly_rent: 18000, has_ac: true },
      ],
      "Sai Enclave — Kondapur": [
        { room_number: "A1", room_type: "double", sharing_capacity: 2, total_beds: 2, monthly_rent: 8500, has_ac: false },
        { room_number: "A2", room_type: "triple", sharing_capacity: 3, total_beds: 3, monthly_rent: 7500, has_ac: false },
      ],
      "Shanti Niketan PG — Andheri East": [
        { room_number: "301", room_type: "double", sharing_capacity: 2, total_beds: 2, monthly_rent: 15000, has_ac: true },
        { room_number: "302", room_type: "quad", sharing_capacity: 4, total_beds: 4, monthly_rent: 13000, has_ac: false },
      ],
      "NestAway Coliving — Indiranagar": [
        { room_number: "Studio 1", room_type: "single", sharing_capacity: 1, total_beds: 1, monthly_rent: 28000, daily_price: 1400, weekly_price: 8000, has_ac: true },
        { room_number: "Twin 2", room_type: "double", sharing_capacity: 2, total_beds: 2, monthly_rent: 18000, daily_price: 1200, weekly_price: 6500, has_ac: true },
        { room_number: "Shared 3", room_type: "shared", sharing_capacity: 4, total_beds: 4, monthly_rent: 12000, daily_price: 900, weekly_price: 5000, has_ac: true },
      ],
      "UrbanNest Coliving — Powai": [
        { room_number: "Studio A", room_type: "single", sharing_capacity: 1, total_beds: 1, monthly_rent: 32000, daily_price: 1600, weekly_price: 9500, has_ac: true },
        { room_number: "Twin B", room_type: "double", sharing_capacity: 2, total_beds: 2, monthly_rent: 20000, daily_price: 1300, weekly_price: 7000, has_ac: true },
      ],
      "Tribe Coliving — Sector 44": [
        { room_number: "Deluxe 1", room_type: "single", sharing_capacity: 1, total_beds: 1, monthly_rent: 35000, daily_price: 1800, weekly_price: 10000, has_ac: true },
        { room_number: "Shared 2", room_type: "shared", sharing_capacity: 3, total_beds: 3, monthly_rent: 15000, daily_price: 1000, weekly_price: 5500, has_ac: true },
      ],
    };
    const roomIds: Record<string, string> = {};
    for (const [propName, rooms] of Object.entries(roomDefs)) {
      for (const r of rooms) {
        const occupied = propName.includes("Koramangala") || propName.includes("HSR") ? 1 : 0;
        const total = r.total_beds as number;
        const status = occupied === 0 ? "available" : occupied === total ? "fully_occupied" : "partially_occupied";
        const { data: room, error: rErr } = await sb.from("rooms").upsert({ ...r, property_id: propIds[propName], occupied_beds: occupied, status }).select("id").maybeSingle();
        if (rErr) throw new Error(`rooms: ${rErr.message}`);
        roomIds[`${propName}:${r.room_number}`] = room!.id;
        const bedRows = Array.from({ length: total }, (_, i) => ({ room_id: room!.id, bed_label: `Bed ${i + 1}`, is_occupied: i < occupied }));
        await sb.from("beds").upsert(bedRows);
        await sb.from("property_images").upsert({ property_id: propIds[propName], room_id: room!.id, url: img.room, sort_order: 9 });
      }
    }

    log.push("tenants/rent");
    const tenantRow = {
      property_id: propIds["Kumar Residency — Koramangala"],
      room_id: roomIds["Kumar Residency — Koramangala:101"],
      user_id: customer.id,
      full_name: "Aarav Sharma",
      phone: "+91 98765 43210",
      email: "customer@staynest.demo",
      check_in_date: "2026-11-01",
      monthly_rent: 12000,
      security_deposit: 24000,
      next_due_date: "2027-01-01",
      status: "active",
    };
    await sb.from("tenants").upsert(tenantRow);
    const { data: tenant } = await sb.from("tenants").select("id, property_id").match({ property_id: propIds["Kumar Residency — Koramangala"], full_name: "Aarav Sharma" }).maybeSingle();
    if (tenant) {
      await sb.from("rent_records").upsert([
        { tenant_id: tenant.id, property_id: tenant.property_id, amount: 12000, due_date: "2026-11-01", paid_date: "2026-11-01", status: "paid", payment_method: "UPI" },
        { tenant_id: tenant.id, property_id: tenant.property_id, amount: 12000, due_date: "2026-12-01", paid_date: "2026-12-03", status: "paid", payment_method: "UPI" },
        { tenant_id: tenant.id, property_id: tenant.property_id, amount: 12000, due_date: "2027-01-01", status: "pending" },
      ]);
    }

    log.push("bookings");
    await sb.from("bookings").upsert([
      { property_id: propIds["NestAway Coliving — Indiranagar"], room_id: roomIds["NestAway Coliving — Indiranagar:Twin 2"], user_id: customer.id, booking_type: "weekly", check_in_date: "2027-01-06", check_out_date: "2027-01-13", guests: 1, total_price: 6500, status: "pending", message: "Looking for a short stay while I finalise a permanent move." },
      { property_id: propIds["Kumar Residency — Koramangala"], room_id: roomIds["Kumar Residency — Koramangala:102"], user_id: customer.id, booking_type: "monthly", check_in_date: "2026-11-01", guests: 1, total_price: 9000, status: "approved", message: "Approved — moved in Nov." },
    ], { onConflict: "property_id,room_id,user_id,check_in_date" });

    log.push("venues");
    const venues = [
      { partner_id: partner.id, public_label: "Venue A", venue_name: "Grand Meridian — Hall 1", exact_address: "12 Conference Avenue, BKC, Mumbai 400051", city: "Mumbai", locality: "Bandra East", contact_person: "Vikram Mehta", contact_phone: "+91 98765 77889", contact_email: "hotel@staynest.demo", description: "A flexible training hall in the city business district with natural light, breakout zones and full AV support.", capacity: 30, seating_arrangements: ["Classroom", "U-Shape"], facilities: ["Projector", "Wi-Fi", "AC", "Whiteboard", "Tea / Coffee", "Parking"], per_day_price: 8000, additional_services: { lunch: 450, sound_system: 2000 }, cancellation_policy: "Free cancellation up to 7 days before the booking date.", photos: [img.v1, img.v2, img.v3], verification_status: "approved" },
      { partner_id: partner.id, public_label: "Venue B", venue_name: "Grand Meridian — Ballroom", exact_address: "12 Conference Avenue, BKC, Mumbai 400051", city: "Mumbai", locality: "Bandra East", contact_person: "Vikram Mehta", contact_phone: "+91 98765 77889", contact_email: "hotel@staynest.demo", description: "Larger hall suited to mid-size corporate workshops with dedicated AV staff and catering kitchen.", capacity: 50, seating_arrangements: ["Conference", "Classroom"], facilities: ["Projector", "Wi-Fi", "AC", "Sound System", "Lunch", "Tea / Coffee", "Parking"], per_day_price: 12000, additional_services: { lunch: 500, sound_system: 2500 }, cancellation_policy: "Free cancellation up to 10 days before the booking date.", photos: [img.v2, img.v4, img.v1], verification_status: "approved" },
      { partner_id: partner.id, public_label: "Venue C", venue_name: "Grand Meridian — Grand Convention", exact_address: "12 Conference Avenue, BKC, Mumbai 400051", city: "Mumbai", locality: "Bandra East", contact_person: "Vikram Mehta", contact_phone: "+91 98765 77889", contact_email: "hotel@staynest.demo", description: "Full-service convention space for large trainings and leadership summits with complete in-house facilities.", capacity: 100, seating_arrangements: ["Theatre", "Conference", "Classroom"], facilities: ["Projector", "Wi-Fi", "AC", "Sound System", "Whiteboard", "Lunch", "Tea / Coffee", "Parking"], per_day_price: 18000, additional_services: { lunch: 600, sound_system: 3500 }, cancellation_policy: "Free cancellation up to 14 days before the booking date.", photos: [img.v3, img.v1, img.v4], verification_status: "approved" },
    ];
    const venueIds: Record<string, string> = {};
    for (const v of venues) {
      const { data, error } = await sb.from("training_venues").upsert(v).select("id").maybeSingle();
      if (error) throw new Error(`venues: ${error.message}`);
      venueIds[v.public_label] = data!.id;
    }

    log.push("availability");
    const availRows: unknown[] = [];
    for (const [label, id] of Object.entries(venueIds)) {
      for (let i = 0; i < 60; i++) {
        const d = new Date();
        d.setDate(d.getDate() + i);
        const blocked = label === "Venue B" && i % 7 === 3;
        availRows.push({ venue_id: id, date: d.toISOString().slice(0, 10), status: blocked ? "blocked" : "available" });
      }
    }
    await sb.from("venue_availability").upsert(availRows);

    log.push("inquiry/quotation");
    const inquiryRow = {
      venue_id: venueIds["Venue A"],
      user_id: customer.id,
      company_name: "Infotech Solutions",
      contact_person: "Aarav Sharma",
      company_email: "customer@staynest.demo",
      phone_number: "+91 98765 43210",
      city: "Mumbai",
      participants: 25,
      start_date: "2027-01-12",
      end_date: "2027-01-13",
      requirements: ["Projector", "Wi-Fi", "AC", "Lunch"],
      notes: "Two-day leadership training for our delivery team.",
      status: "quotation_sent",
      assigned_label: "Venue A",
    };
    const { data: inq } = await sb.from("venue_inquiries").upsert(inquiryRow, { onConflict: "user_id,company_name,start_date" }).select("id").maybeSingle();
    if (inq) {
      const { data: q } = await sb.from("quotations").upsert({ inquiry_id: inq.id, total_amount: 20400, status: "sent", valid_until: "2027-01-05", payment_status: "pending", advance_paid: 0, remaining_amount: 20400, notes: "Venue hire 2 days x ₹8,000 + lunch 25 x ₹450 x 2, less negotiated discount." }).select("id").maybeSingle();
      await sb.from("quotation_items").upsert([
        { quotation_id: q!.id, description: "Venue hire — Venue A (per day)", quantity: 2, unit_price: 8000, amount: 16000 },
        { quotation_id: q!.id, description: "Working lunch (per person per day)", quantity: 50, unit_price: 450, amount: 22500 },
      ]);
    }

    log.push("notifications");
    await sb.from("notifications").upsert([
      { user_id: customer.id, title: "Booking request submitted", body: "Your weekly stay request at NestAway Coliving — Indiranagar has been sent to the owner.", type: "booking" },
      { user_id: customer.id, title: "Quotation ready", body: "A quotation for your corporate training inquiry is available in your dashboard.", type: "quotation" },
      { user_id: owner.id, title: "New booking request", body: "A customer has requested Twin 2 at NestAway Coliving — Indiranagar.", type: "booking" },
    ]);

    return new Response(JSON.stringify({ ok: true, log }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
