// Placeholder history of completed work for the Partner History tab. Replace with the real
// completed pickups / deliveries (by date) from the backend.
const P = (day, time, client, ref, driver, late = 0) => ({ day, time, client, ref, driver, late })

export const HISTORY = {
  pickups: [
    P('Today', '11:42 AM', 'Lenskart Solutions Pvt Ltd', 'DK-48210', 'Mohan Lal'),
    P('Today', '10:15 AM', 'Nykaa Fashion', 'DK-48207', 'Ravi Kumar', 12),
    P('Yesterday', '5:20 PM', 'Myntra Designs Pvt Ltd', 'DK-48155', 'Imran Khan'),
    P('Yesterday', '3:05 PM', 'Meesho Fulfilment', 'DK-48149', 'Sunil Verma'),
    P('Yesterday', '12:40 PM', 'Lenskart Solutions Pvt Ltd', 'DK-48141', 'Mohan Lal', 25),
    P('Yesterday', '10:10 AM', 'Nykaa Fashion', 'DK-48133', 'Ravi Kumar'),
    P('Sun, 26 Oct', '4:30 PM', 'Myntra Designs Pvt Ltd', 'DK-48090', 'Imran Khan'),
    P('Sun, 26 Oct', '1:15 PM', 'Meesho Fulfilment', 'DK-48082', 'Sunil Verma'),
  ],
  deliveries: [
    P('Today', '12:05 PM', 'Croma · Golf Course Rd', 'DL-9921', 'Ravi Kumar'),
    P('Yesterday', '6:10 PM', 'Myntra · Sector 14', 'DL-9874', 'Mohan Lal', 18),
    P('Yesterday', '2:45 PM', 'Reliance Digital · Sohna Rd', 'DL-9860', 'Sunil Verma'),
    P('Sun, 26 Oct', '5:00 PM', 'Croma · DLF Phase 3', 'DL-9802', 'Imran Khan'),
  ],
}
