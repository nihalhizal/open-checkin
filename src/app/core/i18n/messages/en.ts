/**
 * Source dictionary. Its keys define MessageKey, so a missing or misspelled key
 * in another language or in a template call is a compile-time error.
 * Placeholders use {name} syntax.
 */
export const en = {
  'app.demoBadge': 'Demo',
  'app.demoNotice': 'Fictional airline and data. Nothing is booked.',
  'app.skipToContent': 'Skip to main content',
  'app.switchAirline': 'Try {airline}',
  'app.languageSwitcher': 'Language',
  'app.titleSuffix': '{airline} check-in (demo)',

  'steps.label': 'Check-in progress',
  'steps.find': 'Find booking',
  'steps.passengers': 'Passengers',
  'steps.seats': 'Seats',
  'steps.review': 'Review',
  'steps.current': '(current step)',

  'find.title': 'Online check-in',
  'find.intro': 'Check-in is open from {opens} to {closes} hours before departure.',
  'find.reference.label': 'Booking reference',
  'find.reference.hint': '6 letters or numbers, for example {example}',
  'find.lastName.label': 'Last name',
  'find.submit': 'Find my booking',
  'find.searching': 'Searching…',
  'find.demo.title': 'Try a demo booking',

  'demo.twoAdults': 'Two adults, one with missing passport details',
  'demo.adultWithInfant': 'Adult travelling with an infant',
  'demo.seatConflict': 'Seat conflict scenario',
  'demo.family': 'Family with a child',
  'demo.alreadyCheckedIn': 'Everyone already checked in',
  'demo.serverError': 'Simulated server error',

  'validation.referenceRequired': 'Enter your booking reference.',
  'validation.lastNameRequired': 'Enter your last name.',
  'validation.bookingReference': 'A booking reference has 6 letters or numbers.',

  'errors.bookingNotFound':
    'We could not find a booking with these details. Check the reference and last name.',
  'errors.server': 'Something went wrong on our side. Please try again.',
  'errors.network': 'You seem to be offline. Check your connection and try again.',
  'actions.retry': 'Try again',

  'passengers.title': 'Who is checking in?',
  'passengers.listLabel': 'Passengers on booking {reference}',
  'passengers.type.adult': 'Adult',
  'passengers.type.child': 'Child',
  'passengers.type.infant': 'Infant',
  'passengers.status.complete': 'Details complete',
  'passengers.status.missing': 'Passport details missing',
  'passengers.status.checkedIn': 'Already checked in',
  'passengers.empty.title': 'Nothing left to do',
  'passengers.empty.body': 'Everyone on this booking is already checked in.',
  'passengers.findAnother': 'Find another booking',

  'details.title': 'Passport details for {name}',
  'details.number.label': 'Passport number',
  'details.number.hint': '6 to 9 letters or numbers, as printed in the passport',
  'details.nationality.label': 'Nationality',
  'details.nationality.placeholder': 'Select a country',
  'details.expiry.label': 'Expiry date',
  'details.expiry.hint': 'Must still be valid on your departure date, {date}',
  'details.save': 'Save details',
  'details.saving': 'Saving…',
  'details.saved': 'Passport details saved for {name}.',

  'validation.numberRequired': 'Enter the passport number.',
  'validation.numberFormat': 'A passport number has 6 to 9 letters or numbers.',
  'validation.nationalityRequired': 'Select the nationality.',
  'validation.expiryRequired': 'Enter the expiry date.',
  'validation.expiryBeforeDeparture': 'This passport expires before your flight on {date}.',

  'passengers.select': 'Check in {name}',
  'passengers.infantWith': 'Travels with {name}',
  'passengers.continue': 'Continue to seats',
  'passengers.blocked.noneSelected': 'Select at least one passenger to continue.',
  'passengers.blocked.detailsMissing': 'Complete passport details for {names} to continue.',

  'seats.title': 'Choose seats',
  'seats.comingSoon': 'The interactive seat map is being built in the next milestone.',
  'seats.back': 'Back to passengers',
  'seats.map.label': 'Seat map, flight {flight}',
  'seats.map.instructions':
    'Use the arrow keys to move between seats, Home and End for the ends of a row, and Enter to choose.',
  'seats.map.row': 'Row',
  'seats.map.exit': 'Exit',
  'seats.map.front': 'Front of the aircraft',
  'seats.seat.name': 'Seat {seat}',
  'seats.position.window': 'window',
  'seats.position.middle': 'middle',
  'seats.position.aisle': 'aisle',
  'seats.feature.exitRow': 'exit row',
  'seats.feature.extraLegroom': 'extra legroom',
  'seats.price.included': 'included in your fare',
  'seats.state.available': 'available',
  'seats.state.occupied': 'taken',
  'seats.state.mine': 'chosen for {name}',
  'seats.state.companion': 'held for {name}',
  'seats.reason.infant-has-no-seat': 'not available: infants travel on an adult’s lap',
  'seats.reason.exit-row-age': 'not available: exit row seats need passengers aged 16 or over',
  'seats.reason.exit-row-with-infant':
    'not available: passengers travelling with an infant cannot sit in an exit row',
  'seats.legend.title': 'What the seats mean',
  'seats.legend.available': 'Available',
  'seats.legend.paid': 'Available, extra charge',
  'seats.legend.mine': 'Chosen (initials)',
  'seats.legend.occupied': 'Taken',
  'seats.legend.restricted': 'Not allowed for this passenger',
  'seats.hold.label': 'Seat {seat} is held for you',
  'seats.hold.timerLabel': 'Time left to confirm seat {seat}',
  'seats.hold.warning': 'Seat {seat} will be released in {seconds} seconds unless you confirm.',
  'seats.hold.expired': 'The hold on seat {seat} has ended.',

  'flight.summary': 'Flight {number} from {origin} to {destination}',
  'flight.departs': 'Departs',
  'flight.arrives': 'Arrives',
  'flight.localTime': 'local time',
} as const;

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
