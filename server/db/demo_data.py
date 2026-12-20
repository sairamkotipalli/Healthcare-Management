"""
Writes demo data as SQL: doctors, patients, visits, medical records, invoices and notifications.
Started by load-demo-data.sh. All people are made up.

Why a program and not a fixed SQL file: every date is counted from today, so the dashboards look
alive whenever it runs. Running it again replaces the earlier demo data and leaves real accounts alone.
"""
import datetime as dt
import random
import sys

PASSWORD_HASH, PHOTOS = sys.argv[1], set(sys.argv[2].split(','))
rnd = random.Random(7)          # fixed, so every run creates the same people
NOW = dt.datetime.now()
TODAY = NOW.date()
EMAIL = '@example.com'          # reserved for examples: no mail can reach a real person

ORAL, SKIN, EYE, INHALED = 'By mouth', 'On the skin', 'Eye drops', 'Inhaled'

# Doctors: username, name, specialty, fee, availability
DOCTORS = [
    ('dr.meera', 'Meera Krishnan', 'Cardiology', 1200, 'AVAILABLE'),
    ('dr.priya', 'Priya Raman', 'Dermatology', 800, 'AVAILABLE'),
    ('dr.sara', 'Sara Thomas', 'General Medicine', 500, 'AVAILABLE'),
    ('dr.vikram', 'Vikram Reddy', 'Orthopedics', 900, 'AVAILABLE'),
    ('dr.arjun', 'Arjun Nair', 'Pediatrics', 700, 'AVAILABLE'),
    ('dr.imran', 'Imran Qureshi', 'Neurology', 1300, 'AVAILABLE'),
    ('dr.kavitha', 'Kavitha Subramanian', 'Endocrinology', 1000, 'AVAILABLE'),
    ('dr.rohan', 'Rohan Deshmukh', 'Gastroenterology', 1000, 'AVAILABLE'),
    ('dr.nisha', 'Nisha Agarwal', 'Ophthalmology', 750, 'AVAILABLE'),
    ('dr.george', 'George Mathew', 'Oncology', 1500, 'AVAILABLE'),
    ('dr.farah', 'Farah Siddiqui', 'Psychiatry', 1100, 'AVAILABLE'),
    ('dr.suresh', 'Suresh Babu', 'Surgery', 1200, 'UNAVAILABLE'),
    ('dr.deepak', 'Deepak Joshi', 'Urology', 1000, 'AVAILABLE'),
    ('dr.anjali', 'Anjali Menon', 'Radiology', 850, 'AVAILABLE'),
    ('dr.karthik', 'Karthik Srinivasan', 'General Medicine', 500, 'AVAILABLE'),
    ('dr.ritu', 'Ritu Malhotra', 'Cardiology', 1250, 'UNAVAILABLE'),
]

RECEPTION = [('reception', 'Divya Prakash'), ('reception2', 'Joseph Fernandes')]
ADMIN = 'demo.admin'

# Patients: name, sex, age, allergy
PATIENTS = [
    ('Anita Sharma', 'F', 42, 'Penicillin'), ('Rahul Verma', 'M', 35, ''), ('Lakshmi Iyer', 'F', 64, 'Sulfa drugs'),
    ('Aarav Gupta', 'M', 7, ''), ('Fatima Begum', 'F', 51, ''), ('Suresh Pillai', 'M', 58, ''),
    ('Pooja Desai', 'F', 29, 'Dust mites'), ('Manoj Kumar', 'M', 47, ''), ('Diya Menon', 'F', 5, 'Peanuts'),
    ('Ramesh Chandran', 'M', 71, 'Aspirin'), ('Sneha Kulkarni', 'F', 33, ''), ('Abdul Rahman', 'M', 62, ''),
    ('Kavya Reddy', 'F', 24, ''), ('Thomas Varghese', 'M', 55, ''), ('Ishaan Patel', 'M', 10, ''),
    ('Geetha Natarajan', 'F', 68, ''), ('Vivek Malhotra', 'M', 39, 'Penicillin'), ('Neha Bansal', 'F', 27, ''),
    ('Harish Rao', 'M', 45, ''), ('Meenakshi Sundaram', 'F', 59, ''), ('Zoya Khan', 'F', 8, ''),
    ('Prakash Shetty', 'M', 66, ''), ('Ritika Sen', 'F', 31, 'Shellfish'), ('Balaji Venkatesh', 'M', 52, ''),
    ('Mary Joseph', 'F', 73, 'Penicillin'), ('Nikhil Jain', 'M', 22, ''), ('Saanvi Nair', 'F', 12, ''),
    ('Ganesh Moorthy', 'M', 49, ''), ('Shalini Bose', 'F', 37, ''), ('Irfan Ali', 'M', 41, ''),
    ('Padma Krishnamurthy', 'F', 61, ''), ('Rohit Saxena', 'M', 28, ''), ('Advait Joshi', 'M', 4, ''),
    ('Sunita Yadav', 'F', 54, ''), ('Dinesh Karthik', 'M', 36, 'Latex'), ('Leela Mathew', 'F', 48, ''),
    ('Sanjay Mishra', 'M', 63, ''), ('Tanvi Shah', 'F', 19, ''), ('Murugan Selvam', 'M', 57, ''),
    ('Asha Pandey', 'F', 44, ''), ('Kabir Singh', 'M', 9, 'Eggs'), ('Revathi Anand', 'F', 34, ''),
    ('Joseph Daniel', 'M', 69, ''), ('Nandini Hegde', 'F', 26, ''), ('Arvind Swamy', 'M', 53, ''),
    ('Rekha Chauhan', 'F', 65, ''), ('Siddharth Roy', 'M', 30, ''), ('Myra Kapoor', 'F', 6, ''),
    ('Venkat Raghavan', 'M', 60, ''), ('Swathi Ramesh', 'F', 32, ''),
]

STREETS = ['12 Gandhi Road, Adyar', '45 Lake View Street, West Mambalam', '8 Temple Road, Mylapore', '27 Anna Salai, Guindy',
           '3 Beach Road, Besant Nagar', '61 Nehru Street, T. Nagar', '19 Park Avenue, Velachery', '104 Station Road, Tambaram',
           '22 Rajaji Street, Anna Nagar', '5 Church Street, Kilpauk', '78 Market Road, Chromepet', '31 College Road, Nungambakkam',
           '14 Garden Street, Porur', '9 Hill View, Pallavaram', '56 Canal Bank Road, Kotturpuram']

# Cases per specialty: reason, symptoms, diagnosis, medicines, advice, youngest, oldest, sex, chronic, first blood pressure
# Medicine: name, dose, how often, route, purpose
PARA = ('Paracetamol', '650 mg', 'Every 8 hours when needed, 3 days', ORAL, 'Fever and pain')
CASES = {
    'Cardiology': [
        ('Blood pressure is high', 'Headache in the mornings, no chest pain', 'Essential hypertension, stage 2',
         [('Amlodipine', '5 mg', 'Once a day, morning', ORAL, 'Lowers blood pressure'), ('Telmisartan', '40 mg', 'Once a day, morning', ORAL, 'Lowers blood pressure')],
         'Use less salt. Check blood pressure at home twice a week.', 35, 90, None, True, (152, 96)),
        ('Chest tightness when climbing stairs', 'Tightness in the chest on effort, goes away with rest', 'Stable angina',
         [('Atorvastatin', '20 mg', 'Once a day, night', ORAL, 'Lowers cholesterol'), ('Metoprolol succinate', '25 mg', 'Once a day, morning', ORAL, 'Reduces strain on the heart')],
         'Stress test advised. Go to emergency if pain lasts more than 10 minutes.', 48, 90, None, True, (138, 86)),
        ('Cholesterol report review', 'No complaints. LDL 168 mg/dL on the last test', 'High cholesterol',
         [('Rosuvastatin', '10 mg', 'Once a day, night', ORAL, 'Lowers cholesterol')], 'Walk 30 minutes a day. Repeat the lipid test in 8 weeks.', 30, 75, None, True, (128, 82)),
        ('Heart skips a beat sometimes', 'Short palpitations, mostly after coffee', 'Occasional extra heartbeats, harmless', [],
         'ECG is normal. Cut down on coffee and tea.', 20, 50, None, False, (122, 78))],
    'Pediatrics': [
        ('Fever and cough since two days', 'Fever 38.4 C, runny nose, dry cough', 'Viral upper respiratory infection',
         [('Paracetamol syrup 250 mg/5 ml', '5 ml', 'Every 6 hours when needed', ORAL, 'Fever')], 'Plenty of fluids. Come back if fever lasts more than 3 days.', 4, 13, None, False, None),
        ('Ear pain at night', 'Pain in the right ear, fever 38 C, poor sleep', 'Acute middle ear infection',
         [('Amoxicillin suspension 250 mg/5 ml', '5 ml', 'Three times a day, 7 days', ORAL, 'Bacterial infection'), ('Paracetamol syrup 250 mg/5 ml', '5 ml', 'Every 6 hours when needed', ORAL, 'Pain and fever')],
         'Finish all 7 days of the antibiotic. Keep the ear dry.', 4, 13, None, False, None),
        ('Cough and wheezing after playing', 'Wheeze and cough after running, worse in cold air', 'Mild asthma',
         [('Salbutamol inhaler 100 mcg', '2 puffs with spacer', 'When needed', INHALED, 'Opens the airways')], 'Use the spacer. Keep the inhaler at school as well.', 5, 14, None, True, None),
        ('Yearly growth check', 'No complaints, eats and sleeps well', 'Healthy child, normal growth', [], 'Vaccinations are up to date. Next check in one year.', 3, 14, None, False, None)],
    'General Medicine': [
        ('Cold and sore throat', 'Sore throat, blocked nose, mild fever', 'Viral upper respiratory infection',
         [PARA, ('Cetirizine', '10 mg', 'Once a day, night, 5 days', ORAL, 'Runny nose')], 'Rest, warm fluids and salt water gargle.', 16, 90, None, False, (120, 78)),
        ('Tired all the time', 'Tiredness and dizziness for two months. Haemoglobin 9.8 g/dL', 'Iron deficiency anaemia',
         [('Ferrous ascorbate', '100 mg', 'Once a day after lunch', ORAL, 'Raises iron'), ('Folic acid', '5 mg', 'Once a day', ORAL, 'Helps make blood cells')],
         'Eat spinach, dates and lentils. Repeat the blood test in 6 weeks.', 18, 60, 'F', True, (108, 70)),
        ('Yearly health check', 'No complaints', 'Healthy, no active problem', [], 'All tests are in the normal range. Next check in one year.', 18, 80, None, False, (118, 76)),
        ('Blocked nose and face pain for 10 days', 'Pain over the cheeks, thick discharge, fever', 'Bacterial sinusitis',
         [('Amoxicillin and clavulanate', '625 mg', 'Twice a day after food, 7 days', ORAL, 'Bacterial infection'), PARA], 'Steam inhalation twice a day. Finish the antibiotic.', 18, 60, None, False, (122, 80))],
    'Orthopedics': [
        ('Knee pain when walking', 'Pain in both knees, stiff in the morning for 15 minutes', 'Osteoarthritis of the knees',
         [('Paracetamol', '650 mg', 'Twice a day when needed', ORAL, 'Pain'), ('Diclofenac gel 1%', 'Thin layer', 'Three times a day', SKIN, 'Pain and swelling')],
         'Do the knee exercises daily. Avoid squatting.', 50, 90, None, True, (130, 82)),
        ('Lower back pain', 'Pain after long hours of sitting, none in the legs', 'Muscular low back pain',
         [('Ibuprofen', '400 mg', 'Three times a day after food, 5 days', ORAL, 'Pain and swelling')], 'Get up every 45 minutes. Start the back exercises after 3 days.', 20, 58, None, False, (122, 80)),
        ('Twisted ankle while playing', 'Swelling and pain on the outer side of the left ankle', 'Ankle sprain, grade 1',
         [('Ibuprofen', '400 mg', 'Three times a day after food, 3 days', ORAL, 'Pain and swelling')], 'Ice, elastic bandage and rest for one week. X-ray shows no fracture.', 16, 45, None, False, (118, 76))],
    'Dermatology': [
        ('Pimples on the face', 'Blackheads and pimples on the forehead and cheeks', 'Acne, moderate',
         [('Adapalene gel 0.1%', 'Thin layer', 'Once a day, night', SKIN, 'Clears blocked pores'), ('Clindamycin gel 1%', 'Thin layer', 'Once a day, morning', SKIN, 'Reduces bacteria')],
         'Improvement takes 6 to 8 weeks. Use sunscreen during the day.', 16, 34, None, True, (114, 74)),
        ('Itchy dry patches on the hands', 'Dry, red, itchy skin on both hands', 'Hand eczema',
         [('Hydrocortisone cream 1%', 'Thin layer', 'Twice a day, 7 days', SKIN, 'Reduces inflammation'), ('White soft paraffin', 'As needed', 'After every hand wash', SKIN, 'Keeps the skin moist')],
         'Wear gloves when using detergent.', 18, 80, None, True, (120, 78)),
        ('Round itchy patch on the arm', 'Ring-shaped red patch, growing for two weeks', 'Ringworm',
         [('Clotrimazole cream 1%', 'Thin layer', 'Twice a day, 4 weeks', SKIN, 'Fungal infection')], 'Continue for a week after the patch is gone. Do not share towels.', 16, 80, None, False, (118, 76))],
    'Neurology': [
        ('Strong headache on one side', 'Throbbing headache with nausea, two or three times a month', 'Migraine without aura',
         [('Sumatriptan', '50 mg', 'One at the start of an attack', ORAL, 'Stops the attack'), ('Propranolol', '20 mg', 'Twice a day', ORAL, 'Prevents attacks')],
         'Keep a headache diary. Sleep at regular times.', 18, 50, None, True, (118, 76)),
        ('Room spins when turning in bed', 'Spinning for a few seconds when the head moves', 'Positional vertigo',
         [('Betahistine', '16 mg', 'Three times a day, 10 days', ORAL, 'Dizziness')], 'Epley manoeuvre done today. Get up slowly.', 35, 85, None, False, (126, 80)),
        ('Burning feeling in the feet', 'Burning and tingling in both feet at night', 'Diabetic neuropathy',
         [('Pregabalin', '75 mg', 'Once a day, night', ORAL, 'Nerve pain')], 'Check the feet every day. Keep blood sugar under control.', 52, 85, None, True, (134, 84))],
    'Endocrinology': [
        ('Diabetes review', 'More thirst than usual. HbA1c 8.1%', 'Type 2 diabetes',
         [('Metformin', '500 mg', 'Twice a day with meals', ORAL, 'Lowers blood sugar')], 'No sugar in tea. Walk after dinner. Repeat HbA1c in 3 months.', 40, 85, None, True, (134, 84)),
        ('Weight gain and tiredness', 'Gained 4 kg in three months, feels cold. TSH 9.2 mIU/L', 'Underactive thyroid',
         [('Levothyroxine', '50 mcg', 'Once a day, 30 minutes before breakfast', ORAL, 'Replaces thyroid hormone')], 'Take it on an empty stomach. Repeat TSH in 6 weeks.', 25, 70, 'F', True, (120, 78)),
        ('Body pain and weakness', 'Aching bones and muscles. Vitamin D 12 ng/mL', 'Vitamin D deficiency',
         [('Cholecalciferol', '60,000 IU', 'Once a week, 8 weeks', ORAL, 'Raises vitamin D')], 'Twenty minutes of morning sun a day.', 18, 80, None, False, (118, 76))],
    'Gastroenterology': [
        ('Burning in the chest after food', 'Heartburn and sour taste, worse at night', 'Acid reflux disease',
         [('Pantoprazole', '40 mg', 'Once a day before breakfast, 4 weeks', ORAL, 'Reduces acid')], 'Eat dinner three hours before bed. Avoid spicy and fried food.', 20, 80, None, True, (122, 80)),
        ('Loose motions since yesterday', 'Six loose stools, mild cramps, no blood', 'Acute gastroenteritis',
         [('Oral rehydration salts', '1 sachet in 1 litre of water', 'Sip through the day', ORAL, 'Replaces fluids'), ('Ondansetron', '4 mg', 'When needed, up to 3 a day', ORAL, 'Vomiting')],
         'Light food. Come back if there is blood or high fever.', 16, 80, None, False, (112, 72)),
        ('Bloating and cramps', 'Cramps that ease after passing stool, for six months', 'Irritable bowel syndrome',
         [('Mebeverine', '135 mg', 'Three times a day before meals', ORAL, 'Cramps')], 'Note which foods cause trouble. Eat at regular times.', 20, 55, None, True, (118, 76))],
    'Ophthalmology': [
        ('Eyes feel dry at the computer', 'Dry, gritty feeling in both eyes by evening', 'Dry eyes',
         [('Carboxymethylcellulose drops 0.5%', '1 drop in each eye', 'Four times a day', EYE, 'Keeps the eyes moist')], 'Look away from the screen every 20 minutes.', 18, 70, None, True, (118, 76)),
        ('Blurred vision', 'Cloudy vision, glare from headlights at night', 'Early cataract, both eyes', [], 'No surgery needed yet. New glasses prescribed. Review in 6 months.', 55, 90, None, True, (132, 82)),
        ('Red itchy eyes', 'Itching and watering in both eyes', 'Allergic conjunctivitis',
         [('Olopatadine drops 0.1%', '1 drop in each eye', 'Twice a day, 2 weeks', EYE, 'Itching')], 'Do not rub the eyes. Wash the face after being outdoors.', 8, 60, None, False, (116, 74))],
    'Oncology': [
        ('Yearly follow-up', 'No complaints. Mammogram is clear', 'Breast cancer in remission, third year',
         [('Tamoxifen', '20 mg', 'Once a day', ORAL, 'Prevents return of the cancer')], 'Next mammogram in 12 months. Report any new lump at once.', 42, 70, 'F', False, (124, 80)),
        ('Lump in the neck', 'Painless lump, 1.5 cm, noticed a month ago', 'Thyroid nodule, benign', [], 'Needle test shows no cancer. Repeat the ultrasound in 6 months.', 28, 70, None, True, (122, 78))],
    'Psychiatry': [
        ('Worrying all the time', 'Constant worry, tense muscles, poor concentration', 'Generalised anxiety disorder',
         [('Escitalopram', '10 mg', 'Once a day, morning', ORAL, 'Anxiety')], 'Counselling every two weeks. The medicine needs 3 to 4 weeks to work.', 20, 60, None, True, (124, 80)),
        ('Cannot fall asleep', 'Takes two hours to fall asleep, tired in the day', 'Insomnia',
         [('Melatonin', '3 mg', 'One hour before bed, 2 weeks', ORAL, 'Sleep')], 'No phone in bed. Get up at the same time every day.', 22, 75, None, False, (122, 78))],
    'Surgery': [
        ('Swelling in the groin', 'Swelling that appears when lifting and goes back when lying down', 'Inguinal hernia', [], 'Planned keyhole repair. Avoid lifting heavy things.', 35, 80, 'M', True, (128, 82)),
        ('Pain after oily food', 'Pain under the right ribs after meals', 'Gallstones',
         [('Hyoscine butylbromide', '10 mg', 'When needed, up to 3 a day', ORAL, 'Cramps')], 'Low fat diet. Surgery date to be fixed after blood tests.', 30, 70, None, True, (126, 80))],
    'Urology': [
        ('Burning when passing urine', 'Burning and frequent urination for two days', 'Urinary tract infection',
         [('Nitrofurantoin', '100 mg', 'Twice a day after food, 5 days', ORAL, 'Bacterial infection')], 'Drink two to three litres of water a day.', 18, 60, 'F', False, (116, 74)),
        ('Sharp pain in the side', 'Pain from the left side to the groin. Scan shows a 5 mm stone', 'Kidney stone, left',
         [('Tamsulosin', '0.4 mg', 'Once a day, night, 2 weeks', ORAL, 'Helps the stone pass'), PARA], 'Three litres of water a day. Scan again in two weeks.', 22, 60, None, False, (130, 84)),
        ('Getting up at night to urinate', 'Weak stream, gets up three times a night', 'Enlarged prostate, benign',
         [('Tamsulosin', '0.4 mg', 'Once a day, night', ORAL, 'Eases urination')], 'Less to drink after 7 PM. Review in 3 months.', 55, 90, 'M', True, (132, 82))],
    'Radiology': [
        ('Ultrasound of the abdomen', 'Referred for mild discomfort after meals', 'Mild fatty liver, otherwise normal scan', [], 'Report shared with the referring doctor. Less fried food.', 28, 75, None, False, (126, 80)),
        ('Chest X-ray', 'Referred for a cough lasting three weeks', 'Normal chest X-ray', [], 'Report shared with the referring doctor.', 18, 85, None, False, (120, 78))],
}

# Working days (0 is Monday) and hours, in the order of DOCTORS
WEEK = [
    ({0, 1, 2, 3, 4, 5}, 9, 20), ({0, 1, 2, 3, 4, 5}, 10, 20), ({0, 1, 2, 3, 4, 5}, 9, 19), ({0, 1, 2, 3, 4}, 9, 17),
    ({0, 1, 2, 3, 4, 5}, 9, 18), ({0, 2, 4}, 10, 18), ({0, 1, 2, 3, 4}, 9, 16), ({1, 2, 3, 4, 5}, 10, 18),
    ({0, 1, 2, 3, 4, 5}, 9, 17), ({0, 1, 3, 4}, 9, 15), ({1, 2, 3, 4}, 12, 20), ({0, 1, 2, 3, 4}, 9, 13),
    ({0, 2, 3, 5}, 14, 20), ({0, 1, 2, 3, 4}, 9, 17), ({2, 3, 4, 5, 6}, 9, 18), ({0, 1, 2, 3, 4}, 10, 16),
]
KEY_PATIENTS, KEY_DOCTORS = 3, 3     # the first ones have logins for the demo, so they get more visits
SLOTS = [dt.time(h, m) for h in (9, 10, 11, 12, 14, 15, 16, 17, 18, 19) for m in (0, 30)]


for key_doctor in range(KEY_DOCTORS): WEEK[key_doctor][0].add(TODAY.weekday())     # so the demo also works on a Sunday
DAY_NAMES = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']


def q(v):
    """A value as SQL."""
    if v is None: return 'NULL'
    if isinstance(v, bool): return "b'1'" if v else "b'0'"
    if isinstance(v, (int, float)): return str(v)
    if isinstance(v, dt.datetime): return "'" + v.strftime('%Y-%m-%d %H:%M:%S') + "'"
    if isinstance(v, (dt.date, dt.time)): return "'" + v.isoformat() + "'"
    return "'" + v.replace('\\', '\\\\').replace("'", "''") + "'"


def insert(table, columns, rows, base=None):
    for start in range(0, len(rows), 200):
        lines = []
        for n, row in enumerate(rows[start:start + 200], start + 1):
            values = ([f'@{base}+{n}'] if base else []) + [v if isinstance(v, str) and v.startswith('@') else q(v) for v in row]
            lines.append('(' + ','.join(values) + ')')
        print(f"INSERT INTO {table} ({'id,' if base else ''}{columns}) VALUES\n" + ',\n'.join(lines) + ';')


def when(t):
    return t.strftime('%a ') + str(t.day) + t.strftime(' %b, ') + t.strftime('%I:%M %p').lstrip('0')


def phone(n):
    return f'55500{10000 + n * 137:05d}'     # Indian mobile numbers never start with 5


def username(name):
    return name.lower().replace(' ', '.')


def photo(user):
    return f'profile_demo-{user}.jpg' if user in PHOTOS else None


# ---- visits
doctor_of = {}
for i, d in enumerate(DOCTORS):
    doctor_of.setdefault(d[2], []).append(i)


def suits(case, p):
    _, sex, age, allergy = PATIENTS[p]
    if not case[5] <= age <= case[6] or (case[7] and case[7] != sex): return False
    unsafe = {'Penicillin': ['Amoxicillin'], 'Aspirin': ['Ibuprofen', 'Diclofenac']}.get(allergy, [])
    return not any(drug in m[0] for drug in unsafe for m in case[3])


def limits(case):
    """How many visits a problem needs, and the days between them."""
    chronic, treated = case[8], bool(case[3])
    return (6, 18) if chronic and treated else (2, 40) if chronic else (2, 6) if treated else (1, 1)


def free_slots(d, day, after=None):
    """Times inside the doctor's working hours that nobody has yet."""
    days, start, end = WEEK[d]
    return [s for s in SLOTS if day.weekday() in days and start <= s.hour < end and (d, day, s) not in taken and (after is None or s > after)]


def open_case(p, day, doctor=None, after=None):
    """A new problem for a patient, with a doctor of the right specialty who is free that day."""
    choices = []
    for specialty, cases in CASES.items():
        if PATIENTS[p][2] < 15 and specialty not in ('Pediatrics', 'Ophthalmology'): continue
        for c in cases:
            if c[2].startswith('Healthy') and threads[p]: continue     # no clean bill of health for someone under treatment
            if suits(c, p) and c not in [t['case'] for t in threads[p]]:
                for d in doctor_of[specialty]:
                    if (doctor is None or d == doctor) and free_slots(d, day, after): choices.append((c, d))
    if not choices: return None
    c, d = rnd.choice(choices)
    thread = {'case': c, 'doctor': d, 'visits': 0, 'last': None}
    threads[p].append(thread)
    return thread


threads = {p: [] for p in range(len(PATIENTS))}
visits, taken, seen = [], set(), set()


def add_visit(day, p=None, doctor=None, after=None):
    order = [p] if p is not None else rnd.sample(range(len(PATIENTS)), len(PATIENTS))
    for person in order:
        if (person, day) in seen: continue
        ready = [t for t in threads[person] if (doctor is None or t['doctor'] == doctor)
                 and free_slots(t['doctor'], day, after) and t['visits'] < limits(t['case'])[0] and (day - t['last']).days >= limits(t['case'])[1]]
        thread = rnd.choice(ready) if ready and rnd.random() < 0.75 else open_case(person, day, doctor, after) or (rnd.choice(ready) if ready else None)
        if not thread: continue
        free = free_slots(thread['doctor'], day, after)
        early = [s for s in free if s.hour < 18]
        if after is None and len(free) > 6 and early: free = early
        slot = rnd.choice(free)
        taken.add((thread['doctor'], day, slot)); seen.add((person, day))
        at = dt.datetime.combine(day, slot)
        cancelled = rnd.random() < 0.09 and after is None and day != TODAY
        status = 'CANCELLED' if cancelled else 'COMPLETED' if at < NOW - dt.timedelta(minutes=20) else rnd.choice(['SCHEDULED', 'SCHEDULED', 'Pending'])
        visits.append({'p': person, 'd': thread['doctor'], 'at': at, 'status': status, 'case': thread['case'], 'no': thread['visits'],
                       'made': min(at, NOW) - dt.timedelta(days=rnd.randint(1, 9), hours=rnd.randint(0, 8), minutes=rnd.randint(0, 59))})
        if not cancelled: thread['visits'] += 1
        thread['last'] = day
        return True


for back in range(130, -15, -1):      # from 130 days ago to two weeks ahead
    day = TODAY - dt.timedelta(days=back)
    busy = 3 if back > 90 else 4 if back > 60 else 6 if back > 30 else 9 if back >= 0 else 5
    count = rnd.randint(0, 1) if day.weekday() == 6 else max(1, busy // 2) if day.weekday() == 5 else busy + rnd.randint(-2, 3)
    if back % 16 == 5: add_visit(day, p=rnd.randrange(KEY_PATIENTS))
    if back == 0:
        for d in range(KEY_DOCTORS):  # people with a demo login see a full day, with visits still to come
            for _ in range(3): add_visit(day, doctor=d)
            for _ in range(2): add_visit(day, doctor=d, after=NOW.time())
    for _ in range(count): add_visit(day, doctor=rnd.randrange(KEY_DOCTORS) if rnd.random() < 0.3 else None)
for p in range(KEY_PATIENTS):
    for ahead in (2 + p, 9 + p): add_visit(TODAY + dt.timedelta(days=ahead), p=p)
visits.sort(key=lambda v: v['made'])  # numbered in the order they were booked

# ---- rows
users, notes = [], []
for u, name, *_ in DOCTORS: users.append(('User', u + EMAIL, PASSWORD_HASH, photo(u), 'DOCTOR', u))
for p in PATIENTS: users.append(('User', username(p[0]) + EMAIL, PASSWORD_HASH, photo(username(p[0])), 'PATIENT', username(p[0])))
for u, _ in RECEPTION: users.append(('User', u + EMAIL, PASSWORD_HASH, photo(u), 'RECEPTIONIST', u))
users.append(('User', ADMIN + EMAIL, PASSWORD_HASH, None, 'ADMIN', ADMIN))
doctor_user = lambda d: f'@u+{d + 1}'
patient_user = lambda p: f'@u+{len(DOCTORS) + p + 1}'


def body(p):
    """Height and weight that fit the person's age and sex."""
    r = random.Random(p)
    _, sex, age, _ = PATIENTS[p]
    if age < 15: return 77 + 6 * age + r.randint(-3, 3), 2 * (age + 4) + r.randint(-1, 2)
    height = r.randint(163, 181) if sex == 'M' else r.randint(150, 168)
    return height, round(r.uniform(21.5, 28.5) * (height / 100) ** 2)


doctors = [(d[4], d[3], d[0] + EMAIL, d[1], phone(i), d[2], ','.join(DAY_NAMES[w] for w in sorted(WEEK[i][0])), dt.time(WEEK[i][1]), dt.time(WEEK[i][2]),
            doctor_user(i)) for i, d in enumerate(DOCTORS)]
patients = [(f'{STREETS[i % len(STREETS)]}, Chennai {600001 + i * 2}', p[2], body(i)[0], p[0], phone(100 + i), body(i)[1], patient_user(i)) for i, p in enumerate(PATIENTS)]
reception = [(n, phone(300 + i), f'@u+{len(DOCTORS) + len(PATIENTS) + i + 1}') for i, (_, n) in enumerate(RECEPTION)]

appointments, slots, records, medicines, payments = [], [], [], [], []
for n, v in enumerate(visits, 1):
    doctor, patient, case, follow_up = DOCTORS[v['d']], PATIENTS[v['p']], v['case'], v['no'] > 0
    reason = f'Follow-up: {case[2][0].lower() + case[2][1:]}' if follow_up else case[0]
    done = v['status'] == 'COMPLETED'
    appointments.append((v['at'], v['made'], doctor[3], done, done, reason, None, v['status'], f"@d+{v['d'] + 1}", f"@p+{v['p'] + 1}"))
    if v['status'] != 'CANCELLED':
        slots.append((v['at'].date(), (v['at'] + dt.timedelta(minutes=30)).time(), True, v['at'].time(), f"@d+{v['d'] + 1}"))
    if done:
        # Today's newest visits have no record yet, so the doctor has something to write in the demo
        if v['at'].date() < TODAY or v['no'] % 2 == 0 and v['d'] >= KEY_DOCTORS:
            height, weight = body(v['p'])
            if case[9]:
                high, low = case[9]
                drop = min(v['no'] * 7, max(0, high - 124))     # treated blood pressure comes down visit by visit
                bp = f'{high - drop + rnd.randint(-3, 3)}/{low - drop // 2 + rnd.randint(-2, 2)}'
            else:
                bp = f'{rnd.randint(94, 106)}/{rnd.randint(58, 68)}'
            sugar = max(112, 186 - 18 * v['no']) if 'diabetes' in case[2] else None
            better = not case[9] or high - drop < 136
            change = 'Feels better since the last visit.' if case[3] else 'No change since the last visit.'
            symptoms = case[1] if not follow_up else change if case[1].startswith('No complaints') else f'{change} First visit: {case[1][0].lower() + case[1][1:]}'
            records.append((patient[2], patient[3] or 'None known', bp, case[2] + ((', under control' if better else ', improving') if follow_up and case[8] and case[3] else ''), height, case[4],
                            v['at'] + dt.timedelta(minutes=20), sugar, symptoms, weight + rnd.choice([-1, 0, 0, 1]), f'@a+{n}', f"@d+{v['d'] + 1}", f"@p+{v['p'] + 1}"))
            medicines += [(f'@r+{len(records)}', m[1], m[2], m[0], m[4], m[3]) for m in case[3]]
        recent = (TODAY - v['at'].date()).days < 9
        state = 'PAID' if not recent or rnd.random() > 0.2 else 'FAILED' if rnd.random() < 0.25 else 'PENDING'
        payments.append((doctor[3], v['at'] + dt.timedelta(minutes=35) if state == 'PAID' else None, state, f'@a+{n}', f"@d+{v['d'] + 1}"))
    if (NOW - v['made']).days < 12:
        t = when(v['at'])
        notes.append((v['made'], f'Appointment scheduled with Dr. {doctor[1]} on {t}', patient_user(v['p'])))
        notes.append((v['made'], f'New appointment from {patient[0]} on {t}', doctor_user(v['d'])))
        if v['status'] == 'CANCELLED':
            notes.append((min(NOW, v['made'] + dt.timedelta(hours=9)), f'{patient[0]} cancelled the appointment on {t}', doctor_user(v['d'])))
notes.sort(key=lambda x: x[0])
notifications = [(not (NOW - t).total_seconds() < 30 * 3600, m, t, 'APPOINTMENT', u) for t, m, u in notes]

# ---- output
everyone = ','.join(q(u[1]) for u in users)
print('SET NAMES utf8mb4; START TRANSACTION;')
print(f'CREATE TEMPORARY TABLE demo_u AS SELECT id FROM users WHERE email IN ({everyone});')
print('CREATE TEMPORARY TABLE demo_p AS SELECT id FROM patients WHERE user_id IN (SELECT id FROM demo_u);')
print('CREATE TEMPORARY TABLE demo_d AS SELECT id FROM doctors WHERE user_id IN (SELECT id FROM demo_u);')
print('CREATE TEMPORARY TABLE demo_a AS SELECT id FROM appointments WHERE patient_id IN (SELECT id FROM demo_p) OR doctor_id IN (SELECT id FROM demo_d);')
print('CREATE TEMPORARY TABLE demo_r AS SELECT id FROM medical_records WHERE patient_id IN (SELECT id FROM demo_p) OR doctor_id IN (SELECT id FROM demo_d);')
for table, where in [('medical_record_prescriptions', 'medical_record_id IN (SELECT id FROM demo_r)'), ('file_reports', 'medical_record_id IN (SELECT id FROM demo_r)'),
                     ('medical_records', 'id IN (SELECT id FROM demo_r)'), ('payments', 'appointment_id IN (SELECT id FROM demo_a)'), ('appointments', 'id IN (SELECT id FROM demo_a)'),
                     ('doctor_availability', 'doctor_id IN (SELECT id FROM demo_d)'), ('notifications', 'user_id IN (SELECT id FROM demo_u)'), ('patients', 'id IN (SELECT id FROM demo_p)'),
                     ('doctors', 'id IN (SELECT id FROM demo_d)'), ('receptionists', 'user_id IN (SELECT id FROM demo_u)'), ('users', 'id IN (SELECT id FROM demo_u)')]:
    print(f'DELETE FROM {table} WHERE {where};')
for var, table in [('u', 'users'), ('p', 'patients'), ('d', 'doctors'), ('a', 'appointments'), ('r', 'medical_records')]:
    print(f'SET @{var} := (SELECT COALESCE(MAX(id), 0) FROM {table});')
insert('users', 'dtype,email,password,profile_image_url,role,username', users, 'u')
insert('doctors', 'availability,consultation_fee,email,name,phone,specialty,work_days,work_start,work_end,user_id', doctors, 'd')
insert('patients', 'address,age,height,name,phone,weight,user_id', patients, 'p')
insert('receptionists', 'name,phone,user_id', reception)
insert('appointments', 'appointment_time,created_at,fee,is_reminded30m,is_reminded5m,notes,problem,status,doctor_id,patient_id', appointments, 'a')
insert('doctor_availability', 'date,end_time,is_booked,start_time,doctor_id', slots)
insert('medical_records', 'age,allergies,bp,diagnosis,height,notes,record_date,sugar_level,symptoms,weight,appointment_id,doctor_id,patient_id', records, 'r')
insert('medical_record_prescriptions', 'medical_record_id,dosage,frequency,medication_name,purpose,route', medicines)
insert('payments', 'amount,payment_date,status,appointment_id,doctor_id', payments)
insert('notifications', 'is_read,message,timestamp,type,user_id', notifications)
print('COMMIT;')
print(f'{len(DOCTORS)} doctors, {len(PATIENTS)} patients, {len(visits)} appointments, {len(records)} medical records, '
      f'{len(medicines)} prescribed medicines, {len(payments)} invoices, {len(notifications)} notifications', file=sys.stderr)
