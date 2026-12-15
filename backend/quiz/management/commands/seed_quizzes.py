"""
Seed demo content so the app is demo-ready immediately.

Usage:
    python manage.py seed_quizzes
    python manage.py seed_quizzes --with-demo-users

Creates 8 categories with one 10-question quiz each (Python, Math,
General Knowledge, Web Development, English, Science, Computer Basics,
Pakistan Studies). Safe to run again: existing quizzes are skipped.
--with-demo-users also creates a local demo admin and student
(admin / admin12345, ali / ali12345) - local demo only, change them.
"""

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand

from quiz.models import Category, Choice, Question, Quiz

# (question, [choices], index of correct choice)
QUIZZES = [
    (
        "Python",
        "Python Basics",
        "Test your Python basics: functions, lists, loops and more.",
        10,
        [
            ("Which keyword makes a function in Python?",
             ["func", "def", "function", "lambda"], 1),
            ("What is the output of print(2 ** 3)?",
             ["6", "8", "9", "5"], 1),
            ("Which of these is a list?",
             ["(1, 2)", "{1, 2}", "[1, 2]", "{'a': 1}"], 2),
            ("How do you start a comment in Python?",
             ["// comment", "# comment", "/* comment */", "-- comment"], 1),
            ("What does len('hello') return?",
             ["4", "5", "6", "Error"], 1),
            ("Which keyword is used for a loop that repeats while a condition is true?",
             ["for", "loop", "while", "repeat"], 2),
            ("What is the type of the value True?",
             ["str", "int", "bool", "float"], 2),
            ("Which method adds an item to the end of a list?",
             ["add()", "push()", "append()", "insert_end()"], 2),
            ("What is the output of print(10 // 3)?",
             ["3.33", "3", "4", "1"], 1),
            ("Which operator checks if two values are equal?",
             ["=", "==", "!=", "=>"], 1),
        ],
    ),
    (
        "Math",
        "Math Challenge",
        "Quick arithmetic and basic maths. No calculator needed!",
        10,
        [
            ("What is 15 + 27?", ["32", "42", "52", "41"], 1),
            ("What is 9 x 8?", ["64", "72", "81", "69"], 1),
            ("What is 144 / 12?", ["11", "12", "14", "16"], 1),
            ("What is 25% of 200?", ["25", "40", "50", "75"], 2),
            ("What is the next number: 2, 4, 8, 16, ...?", ["20", "24", "32", "64"], 2),
            ("What is 7 squared (7^2)?", ["14", "42", "49", "77"], 2),
            ("If x + 5 = 12, what is x?", ["5", "6", "7", "17"], 2),
            ("How many sides does a hexagon have?", ["5", "6", "7", "8"], 1),
            ("What is 100 - 37?", ["63", "67", "73", "57"], 0),
            ("Which of these is a prime number?", ["9", "15", "21", "13"], 3),
        ],
    ),
    (
        "General Knowledge",
        "General Knowledge",
        "Capitals, science and everyday facts from around the world.",
        10,
        [
            ("What is the capital of Pakistan?",
             ["Karachi", "Lahore", "Islamabad", "Peshawar"], 2),
            ("Which planet is known as the Red Planet?",
             ["Venus", "Mars", "Jupiter", "Saturn"], 1),
            ("What is the chemical symbol for water?",
             ["CO2", "O2", "H2O", "NaCl"], 2),
            ("How many continents are there on Earth?",
             ["5", "6", "7", "8"], 2),
            ("Which is the largest ocean on Earth?",
             ["Atlantic", "Indian", "Arctic", "Pacific"], 3),
            ("Who wrote the play 'Romeo and Juliet'?",
             ["Charles Dickens", "William Shakespeare", "Jane Austen", "Mark Twain"], 1),
            ("How many minutes are there in 2.5 hours?",
             ["120", "140", "150", "180"], 2),
            ("Which gas do plants absorb from the air?",
             ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"], 2),
            ("What is the capital of Japan?",
             ["Seoul", "Beijing", "Bangkok", "Tokyo"], 3),
            ("Which animal is known as the 'King of the Jungle'?",
             ["Tiger", "Elephant", "Lion", "Leopard"], 2),
        ],
    ),
    (
        "Web Development",
        "Web Basics",
        "HTML, CSS and JavaScript essentials for building websites.",
        10,
        [
            ("What does HTML stand for?",
             ["HyperText Markup Language", "HighText Machine Language",
              "Hyperlink Text Mode Language", "Home Tool Markup Language"], 0),
            ("Which tag makes the largest heading in HTML?",
             ["<heading>", "<h6>", "<h1>", "<head>"], 2),
            ("What does CSS stand for?",
             ["Computer Styled Sections", "Cascading Style Sheets",
              "Creative Style System", "Colorful Style Sheets"], 1),
            ("Which keyword declares a variable in modern JavaScript?",
             ["int", "string", "define", "let"], 3),
            ("Which HTML tag creates a hyperlink?",
             ["<link>", "<a>", "<href>", "<url>"], 1),
            ("Which CSS property changes the text colour?",
             ["font-color", "text-style", "color", "foreground"], 2),
            ("How do you write a single-line comment in JavaScript?",
             ["# comment", "<!-- comment -->", "// comment", "** comment"], 2),
            ("Which HTML tag shows an image?",
             ["<image>", "<pic>", "<src>", "<img>"], 3),
            ("Which of these is NOT a programming language?",
             ["Python", "Java", "HTML", "C++"], 2),
            ("In CSS, how do you select an element with id 'header'?",
             [".header", "#header", "header-id", "*header"], 1),
        ],
    ),
    (
        "English",
        "English Grammar",
        "Plurals, tenses, synonyms and everyday grammar.",
        10,
        [
            ("What is the plural of 'child'?",
             ["childs", "childes", "children", "childrens"], 2),
            ("What is the past tense of 'go'?",
             ["goed", "went", "gone to", "going"], 1),
            ("She ___ to school every day.",
             ["go", "going", "goes", "gone"], 2),
            ("Which word is a synonym of 'happy'?",
             ["sad", "angry", "joyful", "tired"], 2),
            ("Which word is an antonym of 'hot'?",
             ["warm", "cold", "dry", "bright"], 1),
            ("Which sentence is correct?",
             ["I has a book.", "He have a book.", "They is students.",
              "I have a book."], 3),
            ("In 'a big house', which word is the adjective?",
             ["a", "big", "house", "none of these"], 1),
            ("___ apple a day keeps the doctor away.",
             ["A", "An", "The a", "Some a"], 1),
            ("What is the comparative form of 'good'?",
             ["gooder", "more good", "better", "best"], 2),
            ("Which of these words is a pronoun?",
             ["run", "quickly", "they", "happy"], 2),
        ],
    ),
    (
        "Science",
        "Science Explorer",
        "Planets, the human body, forces and everyday science.",
        10,
        [
            ("Which planet is closest to the Sun?",
             ["Venus", "Mercury", "Earth", "Mars"], 1),
            ("Which gas do humans need to breathe to live?",
             ["Carbon dioxide", "Nitrogen", "Oxygen", "Helium"], 2),
            ("Which part of the cell is known as its powerhouse?",
             ["Nucleus", "Ribosome", "Mitochondria", "Cell wall"], 2),
            ("At what temperature does water boil at sea level?",
             ["80°C", "90°C", "100°C", "120°C"], 2),
            ("Which organ pumps blood around the body?",
             ["Liver", "Brain", "Lung", "Heart"], 3),
            ("What is the unit of force?",
             ["Joule", "Newton", "Watt", "Pascal"], 1),
            ("What is the process by which plants make their food?",
             ["Respiration", "Photosynthesis", "Digestion", "Evaporation"], 1),
            ("Which is the hardest naturally occurring substance?",
             ["Gold", "Iron", "Diamond", "Quartz"], 2),
            ("About how fast does light travel?",
             ["300 km/s", "3,000 km/s", "30,000 km/s", "300,000 km/s"], 3),
            ("Which metal is liquid at room temperature?",
             ["Mercury", "Copper", "Aluminium", "Zinc"], 0),
        ],
    ),
    (
        "Computer Basics",
        "Computer Basics",
        "Hardware, software and the basics every student should know.",
        10,
        [
            ("What does CPU stand for?",
             ["Central Processing Unit", "Computer Personal Unit",
              "Central Program Utility", "Control Processing Utility"], 0),
            ("Which of these is an input device?",
             ["Monitor", "Printer", "Keyboard", "Speaker"], 2),
            ("Which of these stores data permanently?",
             ["RAM", "CPU", "SSD", "Monitor"], 2),
            ("How many bits are there in one byte?",
             ["4", "8", "16", "32"], 1),
            ("Which of these is an operating system?",
             ["Windows", "Chrome", "MS Word", "Photoshop"], 0),
            ("What does WWW stand for?",
             ["World Web Window", "World Wide Web", "Web World Wide",
              "Wide World Web"], 1),
            ("Which shortcut copies selected text?",
             ["Ctrl + V", "Ctrl + X", "Ctrl + C", "Ctrl + P"], 2),
            ("Which file extension is used for a PDF document?",
             [".docx", ".pdf", ".mp3", ".jpg"], 1),
            ("What does RAM stand for?",
             ["Rapid Access Machine", "Random Access Memory",
              "Read And Modify", "Remote Access Memory"], 1),
            ("The binary number system uses which digits?",
             ["0 to 9", "1 and 2", "0 and 1", "A and B"], 2),
        ],
    ),
    (
        "Pakistan Studies",
        "Pakistan Studies",
        "History, geography and national symbols of Pakistan.",
        10,
        [
            ("Who is the founder of Pakistan?",
             ["Allama Iqbal", "Muhammad Ali Jinnah", "Liaquat Ali Khan",
              "Sir Syed Ahmed Khan"], 1),
            ("When did Pakistan become independent?",
             ["14 August 1947", "15 August 1947", "23 March 1940",
              "14 August 1948"], 0),
            ("What is the national language of Pakistan?",
             ["Punjabi", "Sindhi", "Urdu", "Pashto"], 2),
            ("Which is the largest city of Pakistan?",
             ["Lahore", "Karachi", "Islamabad", "Faisalabad"], 1),
            ("Who is the national poet of Pakistan?",
             ["Faiz Ahmed Faiz", "Mirza Ghalib", "Allama Iqbal",
              "Ahmed Faraz"], 2),
            ("Which is the longest river in Pakistan?",
             ["Jhelum", "Chenab", "Indus", "Ravi"], 2),
            ("What is the national animal of Pakistan?",
             ["Lion", "Markhor", "Snow leopard", "Deer"], 1),
            ("What is the currency of Pakistan?",
             ["Taka", "Rupee", "Dinar", "Riyal"], 1),
            ("Who was the first Prime Minister of Pakistan?",
             ["Muhammad Ali Jinnah", "Ayub Khan", "Liaquat Ali Khan",
              "Zulfikar Ali Bhutto"], 2),
            ("Which is the highest mountain peak in Pakistan?",
             ["Nanga Parbat", "Mount Everest", "K2", "Rakaposhi"], 2),
        ],
    ),
]


class Command(BaseCommand):
    help = "Create demo categories, quizzes, questions and choices."

    def add_arguments(self, parser):
        parser.add_argument(
            "--with-demo-users",
            action="store_true",
            help="Also create local demo users: admin/admin12345 and ali/ali12345.",
        )

    def handle(self, *args, **options):
        for category_name, title, description, minutes, questions in QUIZZES:
            category, _ = Category.objects.get_or_create(name=category_name)
            quiz, created = Quiz.objects.get_or_create(
                title=title,
                defaults={
                    "description": description,
                    "category": category,
                    "time_limit_minutes": minutes,
                },
            )
            if not created:
                self.stdout.write(f"Skipped (already exists): {title}")
                continue
            for text, choices, correct_index in questions:
                question = Question.objects.create(quiz=quiz, text=text)
                Choice.objects.bulk_create(
                    [
                        Choice(
                            question=question,
                            text=choice_text,
                            is_correct=(index == correct_index),
                        )
                        for index, choice_text in enumerate(choices)
                    ]
                )
            self.stdout.write(
                self.style.SUCCESS(f"Created: {title} ({len(questions)} questions)")
            )

        if options["with_demo_users"]:
            if not User.objects.filter(username="admin").exists():
                User.objects.create_superuser(
                    "admin", "admin@example.com", "admin12345"
                )
                self.stdout.write("Created demo admin: admin / admin12345")
            if not User.objects.filter(username="ali").exists():
                User.objects.create_user("ali", "ali@mail.com", "ali12345")
                self.stdout.write("Created demo student: ali / ali12345")
