/**
 * Shorter search titles for posts whose own title is over 60 characters, where
 * Google is likely to cut it. Used for <title> and the share-card titles only:
 * the heading on the page, the address and the post in the database keep the
 * full title.
 *
 * Keyed by the full title on purpose. If a post is renamed in Admin → Blogs, its
 * entry here stops matching and the new title is used as written.
 */
export const BLOG_SHORT_TITLES = {
  "BIS Certification for HVAC Copper Tubes: What IS 10773 and the ISI Mark Really Mean":
    "BIS Certification for Copper Tubes: IS 10773 & ISI Mark",
  "How to Choose Copper Tubes for VRV/VRF Systems: 7 Things to Check":
    "Choosing Copper Tubes for VRV/VRF Systems: 7 Checks",
  "Copper Pipe Gauge Chart: SWG to mm for AC and Refrigeration Tubes":
    "Copper Pipe Gauge Chart: SWG to mm for AC Tubes",
  "Copper Pipe Weight Formula: How to Calculate kg per Metre, with a Chart":
    "Copper Pipe Weight Formula: kg per Metre, with Chart",
  "Copper Tube Pressure Ratings: Choosing Wall Thickness for R32, R410A, R454B & R290":
    "Copper Tube Pressure Ratings: R32, R410A, R454B & R290",
  "How to Install Copper Tubes for AC and Refrigeration: A 10-Step Guide":
    "How to Install AC Copper Tubes: A 10-Step Guide",
  "Pancake Coil vs Straight Length Copper Tube: Which One Do You Need?":
    "Pancake Coil vs Straight Copper Tube: Which to Use",
  "ASTM B280 vs EN 12735 vs EN 1057 vs EN 13348 & JIS H3300 — Which Copper Tube Standard Actually Matters?":
    "ASTM B280 vs EN 12735 vs EN 1057: Copper Tube Standards",
  "Medical Gas Copper Tube Manufacturer in India for Kenya & Africa":
    "Medical Gas Copper Tube Manufacturer for Kenya & Africa",
  "EN 13348 Medical Gas Copper Tube: What the Standard Demands and Why There's No Margin for Error":
    "EN 13348 Medical Gas Copper Tube: What It Demands",
  "Can You Reuse Old Copper Pipe When Changing Your AC? An Honest Answer":
    "Can You Reuse Old Copper Pipe for a New AC?",
  "Copper, Aluminium or CPVC: What Actually Belongs in Indian HVAC and Plumbing Lines":
    "Copper vs Aluminium vs CPVC for HVAC and Plumbing",
  "What Makes a Premium Copper Tube? The Manufacturing Details Most Buyers Never See":
    "What Makes a Premium Copper Tube?",
  "Why Copper Tubes Fail: The Problems That Start Long Before Installation":
    "Why Copper Tubes Fail: Causes and Prevention",
  "Inside Our Quality Lab: Every Test a Premium Copper Tube Must Pass Before Dispatch":
    "Inside Our Copper Tube Quality Lab: Every Test",
  "Copper Tube Quality Tests: Every Test That Matters (And Why Some Manufacturers Skip Them)":
    "Copper Tube Quality Tests: Every Test That Matters",
  "Is Copper Plumbing Really Too Expensive? The True Cost of Water Pipes in Indian Homes":
    "Is Copper Plumbing Expensive? True Cost for Indian Homes",
  "PTP K-Series: A Dedicated Copper Tube Line for VRF & VRV Systems":
    "PTP K-Series: Our Copper Tube Line for VRF & VRV Systems",
  "Copper Tubes for Data Centre Cooling: Ready in 8 Days for a Delhi Project":
    "Data Centre Copper Tubes: Ready in 8 Days, Delhi",
  "From Order to Site: How We Deliver Copper Tube Project Orders On Time":
    "How We Deliver Copper Tube Project Orders On Time",
  "Copper Tube on India's Coasts: Salt, Humidity and What the Monsoon Does to a Refrigerant Line":
    "Copper Tube on India's Coasts: Salt, Humidity, Monsoon",
  "Copper Crosses $14,500 a Tonne: What It Means for Copper Tube Buyers in India":
    "Copper Above $14,500 a Tonne: What Buyers Should Know",
  "The Global Copper Market Explained: LME, Supply Chains & Price Volatility":
    "Global Copper Market Explained: LME and Prices",
};
