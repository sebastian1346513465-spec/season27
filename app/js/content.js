// Workouts, food, urge moves, product guides.
export const WORKOUTS = {
  none: [
    [['Push-ups', 'Hands under shoulders, body straight. On your knees is fine at first.', '8 to 15'], ['Squats', 'Sit back like there is a chair. Heels stay down.', '15 to 20'], ['Backpack rows', 'Load a backpack with books, lean forward, pull it to your belly.', '10 to 15'], ['Plank', 'Elbows down, squeeze your stomach, do not let your hips sag.', '20 to 45 seconds']],
    [['Pike push-ups', 'Hips high in an upside-down V, lower your head toward the floor.', '6 to 10'], ['Reverse lunges', 'Step back, drop the knee softly, drive up through the front heel.', '10 each leg'], ['Backpack curls', 'Hold the top handle, elbows still, curl slowly.', '10 to 15'], ['Glute bridges', 'On your back, push your hips up and squeeze for a second.', '15 to 20']],
  ],
  dumbbells: [
    [['Floor press', 'Lie down, press both dumbbells up over your chest.', '8 to 12'], ['Goblet squats', 'Hold one dumbbell at your chest and squat.', '10 to 15'], ['One-arm rows', 'Hand on a chair, pull the dumbbell to your hip.', '8 to 12 each side'], ['Plank', 'Squeeze your stomach, hips level.', '20 to 45 seconds']],
    [['Shoulder press', 'Press from your shoulders to straight arms.', '8 to 12'], ['Romanian deadlifts', 'Push your hips back, flat back, feel the back of your legs.', '10 to 12'], ['Curls', 'Elbows still, lower slowly.', '10 to 12'], ['Push-ups', 'Body straight, chest close to the floor.', '8 to 15']],
  ],
  gym: [
    [['Bench press', 'Start light and use a spotter or safety pins.', '8 to 10'], ['Leg press or squats', 'Go as deep as you can keep your back flat.', '8 to 12'], ['Seated rows', 'Chest up, pull to your belly.', '8 to 12'], ['Plank', 'Hips level.', '30 to 60 seconds']],
    [['Lat pulldowns', 'Pull the bar to your upper chest.', '8 to 12'], ['Romanian deadlifts', 'Flat back, hips back. Learn it light.', '8 to 10'], ['Shoulder press', 'Dumbbells or machine.', '8 to 12'], ['Curls', 'Slow on the way down.', '10 to 12']],
  ],
};
export const RECORDS = { pushups: ['Push-ups in a row', 'reps'], plank: ['Longest plank', 'seconds'], squats: ['Squats in a row', 'reps'], pullups: ['Pull-ups in a row', 'reps'] };

// name, calories, protein grams. Rounded everyday portions.
export const FOODS = [['Eggs (2)', 140, 12], ['Eggs, toast and cheese', 420, 24], ['Oatmeal with milk', 300, 13], ['Cereal with milk', 280, 9], ['Peanut butter sandwich', 400, 15], ['Banana', 105, 1], ['Glass of whole milk', 150, 8], ['Yogurt', 150, 12], ['Chicken and rice', 600, 42], ['Burger', 550, 28], ['Pizza (2 slices)', 570, 24], ['Pasta with meat sauce', 650, 30], ['Rice and beans', 420, 15], ['Tuna sandwich', 430, 28], ['Steak and potatoes', 700, 45], ['Burrito', 700, 30], ['Noodles', 400, 10], ['Nuts (handful)', 180, 6], ['Protein bar', 220, 20], ['Milk, banana, peanut butter and oats shake', 650, 26]];

export const URGE_PLACES = {
  pc: ['On my PC', ['Stand up and push your chair in', 'Leave the room and leave the door open', 'Drink a full glass of cold water', 'Do 10 push-ups or 20 squats']],
  bed: ['In bed', ['Get up and turn the light on', 'Put your phone in another room', 'Splash cold water on your face', 'Sit in a different room until the timer ends']],
  phone: ['On my phone', ['Close the app and put the phone face down', 'Walk to where other people are', 'Drink a full glass of cold water', 'Do 20 squats']],
  shower: ['Bathroom', ['Finish up and get dressed', 'Leave the bathroom', 'Walk outside or to another room', 'Eat something or drink water']],
};
export const TRIGGERS = ['Bored', 'Stressed', 'Lonely', 'Saw something', 'Tired', 'Up late'];

const search = q => `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}`;
const P = (name, why, how, avoid) => ({ name, why, how, avoid, link: search(name) });
const cleanser = P('CeraVe Hydrating Cleanser or Vanicream Gentle Cleanser', 'Cleans without stripping your skin.', 'Morning and night, lukewarm water, 30 seconds.');
const moist = P('CeraVe Moisturizing Lotion or Vanicream Moisturizer', 'Keeps skin calm, even if you are oily.', 'Thin layer after washing.');
const spf = P('Face sunscreen SPF 30 or higher, oil-free', 'Stops marks from getting darker.', 'Every morning you go outside.');
// ask: [question, answers, index of the answer that means "see someone first"]
export const GUIDES = {
  acne: { name: 'Breakouts', words: /acne|pimple|breakout|zit|blackhead|spots/i, ask: [['How bad is it?', ['A few spots', 'Lots of red spots', 'Deep, painful lumps'], 2], ['Is your skin sensitive?', ['No', 'Yes']]],
    see: 'Deep or painful acne can scar, and store products rarely fix it. A doctor or dermatologist can, so book that first.',
    habits: ['Wash twice a day, not more', 'Do not pick. That is what leaves marks', 'Change your pillowcase every week'],
    items: a => [cleanser, a[1] ? P('Benzoyl peroxide 2.5% gel', 'Kills acne bacteria.', 'Every other night at first, small amount.', 'It bleaches towels and shirts.') : P('Adapalene 0.1% gel (Differin)', 'Clears pores and prevents new spots.', 'Pea-sized for the whole face at night. Start every third night. Takes 8 to 12 weeks.', 'Stop if it burns. Not for use during pregnancy.'), moist, spf] },
  dry: { name: 'Dry skin', words: /dry skin|flaky|flakes|peeling/i, ask: [['Is it itchy, cracked or bleeding?', ['No', 'Yes'], 1]], see: 'Itchy or cracked skin may be eczema. A doctor can give you a cream that works faster than guessing.',
    habits: ['Use lukewarm water, not hot', 'Moisturize while your skin is still damp'], items: () => [cleanser, P('CeraVe Moisturizing Cream (tub)', 'Thicker than lotion, repairs the skin barrier.', 'Morning and night.'), P('Aquaphor or plain petroleum jelly', 'Seals very dry patches and lips.', 'Thin layer at night.', 'Skip it on areas that break out.')] },
  debloat: { name: 'Puffy face', words: /debloat|bloat|puffy|puffiness|swollen face|water retention/i, ask: [['When is it puffy?', ['Mostly mornings', 'All day', 'It came on suddenly or hurts'], 2], ['Last few nights of sleep?', ['8 hours or more', 'Less than 8']], ['Salty food or fast food lately?', ['Not much', 'A lot']], ['Stuffy nose or allergies?', ['No', 'Yes']]],
    see: 'Sudden or painful swelling is not something to fix with products. Tell an adult and see a doctor today. If your lips, tongue or throat swell or breathing is hard, call 911.',
    habits: a => ['Cold water on your face for 30 seconds after waking', 'Get up and move. Morning puffiness drains in an hour or two', ...(a[1] ? ['Your sleep is the likely cause. Protect 8 to 10 hours this week'] : []), ...(a[2] ? ['Cut back on chips, noodles and fast food at night. Keep eating enough though, you are building size'] : []), 'Sleep on your back with your head slightly raised'],
    items: a => [P('Gel eye mask or cold pack', 'Cold shrinks puffiness for a while.', '5 to 10 minutes, wrapped in cloth.'), ...(a[3] ? [P('Saline nasal spray', 'Clears a stuffy nose, which adds to puffy eyes.', 'Follow the label. Ask a pharmacist about allergy medicine.')] : []), P('Reusable water bottle, 24 oz', 'Steady water beats chugging at night.', 'Fill it 3 times a day.')], note: 'Skip debloat pills, water pills and teas. They can be risky and they do not change your face.' },
  eyes: { name: 'Tired eyes', words: /dark circle|eye bag|tired eyes|under.?eye/i, ask: [['Do they stay even after good sleep?', ['Not sure', 'Yes', 'No']]], habits: ['Lights out on time for 7 nights in a row, then look again', 'Do not rub your eyes'],
    items: () => [P('Caffeine eye serum (The Ordinary Caffeine 5%)', 'A small, short-term help with puffiness.', 'One drop in the morning.'), spf], note: 'Some dark circles are just how your face is built. That is normal and no cream removes them.' },
  teeth: { name: 'Teeth', words: /teeth|tooth|gum|braces|whiten|breath/i, ask: [['What bothers you most?', ['Yellow or stained', 'Crooked', 'Bad breath', 'Pain or bleeding'], 3], ['Seen a dentist in the last year?', ['Yes', 'No']]],
    see: 'Pain or bleeding that lasts needs a dentist. Go soon: early fixes are quick and cheap. Keep brushing gently until then.',
    habits: a => ['Brush 2 minutes, twice a day. Spit, do not rinse', 'Floss at night', 'Brush your tongue', ...(a[1] ? ['Book a cleaning. It removes stains that brushing cannot'] : []), ...(a[0] === 1 ? ['Ask a dentist or orthodontist about straightening. Never try to move teeth yourself'] : [])],
    items: a => [P('Soft electric toothbrush with a 2 minute timer', 'Cleans better and stops you pressing too hard.', 'Let it do the work, small circles.'), P('Fluoride toothpaste', 'Protects against cavities.', 'Pea-sized amount.'), P('Floss picks or water flosser', 'Gets what a brush cannot reach.', 'Every night.'), ...(a[0] === 2 ? [P('Tongue scraper', 'Most bad breath comes from the tongue.', 'Once a day, gently.')] : [])], note: 'Under 18? Ask a dentist before any whitening strips. They can hurt young teeth.' },
  size: { name: 'Getting bigger', words: /bulk|gain weight|bigger|mass gainer|protein powder|creatine|skinny|muscle/i, ask: [['Do you eat 3 meals and 2 snacks most days?', ['Not yet', 'Yes']], ['Losing weight without trying, or often no appetite?', ['No', 'Yes'], 1]], see: 'Losing weight or having no appetite for a while is worth a checkup before you try to bulk.',
    habits: ['Eat every 3 hours or so, even when you are not that hungry', 'Drink a homemade shake daily: whole milk, banana, peanut butter, oats', 'Add reps or weight to your workout each week', 'Sleep 8 to 10 hours. That is when you grow'],
    items: () => [P('Peanut butter', 'Cheap calories. Two spoons add about 190.', 'On toast, in shakes.', 'Skip it if you have a nut allergy.'), P('Whole milk', 'Calories and protein in one glass.', 'With meals.', 'Use lactose-free if milk upsets you.'), P('Oats', 'Easy to blend into a shake.', 'Half a cup per shake.'), P('Plain whey protein, NSF Certified for Sport', 'Handy if you miss protein from food. Not required.', 'One scoop on days you fall short.')], note: 'Skip pre-workout, testosterone boosters and anything a video calls a hormone hack. Talk to a doctor and a parent before creatine.' },
  hair: { name: 'Hair', words: /hair|dandruff|greasy/i, ask: [['What is the problem?', ['Greasy', 'Dry or frizzy', 'Flakes', 'Hair falling out in patches'], 3]], see: 'Hair falling out in patches needs a doctor. It is often treatable.', habits: ['Get a haircut every 4 to 6 weeks', 'Rinse well after sweating'],
    items: a => [a[0] === 2 ? P('Ketoconazole 1% shampoo (Nizoral)', 'Fights the yeast behind most flakes.', 'Twice a week, leave on 3 to 5 minutes.') : P('Gentle shampoo and conditioner', 'Clean without drying.', a[0] ? 'Every 2 to 3 days.' : 'Every day or every other day.'), P('Light styling cream', 'Controls hair without a crunchy look.', 'Coin-sized, on damp hair.')] },
};
export const FACE_ZONES = { breakouts: ['Red spots or breakouts', 'acne'], dryness: ['Dry or flaky patches', 'dry'], puffiness: ['Puffy cheeks or eyes', 'debloat'], tired_eyes: ['Dark or tired under-eyes', 'eyes'], lips: ['Dry or cracked lips', 'dry'], teeth: ['Teeth: stains, plaque or sore gums', 'teeth'] };
export const LEVELS = ['Clear', 'A little', 'A lot'];
