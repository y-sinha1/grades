// Naperville North course list, 2025-2026, transcribed from the school's sheet.
// One course per line:  Name | S1 code | S2 code | type | flags
//   type   -  yearlong     /  one semester (a blank code means not offered that semester)
//   flags  w  weighted     d  dual credit and weighted   b  blended   o  online
//          a  application  2  takes two periods          c  meets at Central
const CATALOG = {
'English': `
English 1|C12011|C12012|-|
Honors English 1|C120H1|C120H2|-|w
English 2|C17011|C17012|-|
Honors English 2|C170H1|C170H2|-|w
English 2: Journalism|C19011|C19012|-|
Honors Eng 2: Journalism|C190H1|C190H2|-|w
Speech Communication|C20011|C20012|/|
English 3|C25011|C25012|-|
Honors English 3|C250H1|C250H2|-|w
American Studies|C27011|C27012|-|
AP Lang & Comp|C280A1|C280A2|-|w
Writing Style & Forms|C34011||/|
SR Rhetoric|C37011|C37012|/|
Blended SR Rhetoric|C370N1||/|b
Honors SR Rhetoric|C370H1||/|w
Blended Honors SR Rhetoric|C370G1||/|wb
Composition & Reflection|C38511|C38512|-|
Creative Writing|C39011|C39012|/|
Blended Creative Writing|C390N1|C390N2|/|b
20th Century Literature||C40012|/|
Blended 20th Century Lit||C400N2|/|b
English Literature|C410W1|C410W2|/|w
Blended Themes in West Lit||C435G2|/|b
Themes in West Literature|C435W1|C435W2|/|w
Special Topics in Literature||C44012|/|
Blended Special Topics in Lit||C440N2|/|b
World Literature||C45012|/|
Blended World Literature||C450N2|/|b
Blended African Am Literature|C455N1|C455N2|/|b
Literary Themes|C46011|C46012|/|
Blended Literary Themes|C460N1|C460N2|/|b
AP Lit & Comp|C480A1|C480A2|-|w
Blended AP Lit & Comp|C480T1|C480T2|-|wb
Blended Advanced Media Lab|C505N1|C505N2|-|b
Advanced Speech||C53012|/|
Mass Media|C56011|C56012|/|
Film as Literature|C57011|C57012|/|
Blended Film Production||C580N2|/|b`,
'Math': `
Algebra 1|M19011|M19012|-|
Algebra 1 w/Geometry|M28011|M28012|-|
Geometry in Const|M32011|M32012|-|2
Geometry|M34011|M34012|-|
Honors Geometry|M340H1|M340H2|-|w
Algebra 2: Model/Prob Solving|M42011|M42012|-|
Algebra 2|M43011|M43012|-|
Blended Algebra 2|M430N1|M430N2|-|b
Honors Algebra 2|M430H1|M430H2|-|w
Quantitative Lit w/Statistics|M45011|M45012|-|
Data Science|M47011|M47012|-|
Business Precalculus|M52011|M52012|-|
Blended Business Precalculus|M520N1|M520N2|-|b
AP Precalculus AB|M540A1|M540A2|-|w
AP Precalculus BC|M550A1|M550A2|-|w
Honors Precalculus|M530H1|M530H2|-|w
AP Calculus AB|M600A1|M600A2|-|w
AP Calculus BC|M610A1|M610A2|-|w
Multivariable Calc w/Lin Alg|M650E1|M650E2|-|d
Blended AP Statistics|M680A1|M680A2|-|wb
AP Statistics|M680A1|M680A2|-|w
Differential Equations|M660E1|M660E2|-|dc`,
'Science': `
Earth Science|S15011|S15012|-|
Astronomy|S19011|S19012|/|
AP Environmental Science|S220A1|S220A2|-|w
Veterinary Science|S23011|S23012|-|
Principles of Bio/Chemistry|S25011|S25012|-|
Biology|S31011|S31012|-|
AP Biology|S400A1|S400A2|-|w
Anatomy & Physiology|S440W1|S440W2|-|w
Blended Anat & Physiology|S440G1|S440G2|-|wb
PLTW Prin of Biomedical Sci|S47011|S47012|-|
PLTW Human Body Systems|S47511|S47512|-|
PLTW Medical Interventions|S480D1|S480D2|-|
Chemistry|S50011|S50012|-|
Honors Chemistry|S500H1|S500H2|-|w
Blended Advanced Chemistry|S530G1|S530G2|/|wb
AP Chemistry|S560A1|S560A2|-|w
Physics|S59011|S59012|-|
AP Physics 1|S600A1|S600A2|-|w
AP Physics 2|S630A1|S630A2|-|w
Research & Design|S65011|S65012|-|
AP Physics C|S680A1|S680A2|-|w`,
'Social Studies': `
World Cultures|T10011|T10012|-|
Blended World Cultures|T100N1|T100N2|-|b
AP Human Geography|T150A1|T150A2|-|w
World History|T23011|T23012|-|
Blended World History|T230N1|T230N2|-|b
20th Century History||T26012|/|
Blended 20th Century History||T260N2|/|b
AP World History|T280A1|T280A2|-|w
Blended AP World History|T280T1|T280T2|-|wb
AP European History|T290A1|T290A2|-|w
Blended AP European History|T290T1|T290T2|-|wb
Civics|T30011|T30012|/|
Online Civics|T300M1|T300M2|/|o
Blended Civics|T300N1|T300N2|/|b
AP US Govt & Politics||T360A2|/|w
AP Comparative Gov/Politics|T380A1||/|w
US History|T40011|T40012|-|
Online US History|T400M1|T400M2|-|o
Blended US History|T400N1|T400N2|-|b
AP US History|T460A1|T460A2|-|w
Blended AP US History|T460T1|T460T2|-|wb
American Studies|T48011|T48012|-|
Military History||T510W2|/|w
Chicago History|T520W1|T520W2|/|w
Modern Amer Social History|T530W1||/|w
Peace & Conflict Studies||T59012|/|
Economics|T60011|T60012|/|
Blended Economics|T600N1|T600N2|/|b
AP Micro Economics|T630A1||/|w
Blended AP Micro Economics|T630T1||/|wb
AP Macro Economics||T620A2|/|w
Blended AP Macro Economics||T620T2|/|wb
Legal Issues in Amer Society|T65011|T65012|/|
Sociology|T74011|T74012|/|
Intro to Psychology|T76011|T76012|/|
Blended Intro to Psychology|T760N1|T760N2|/|b
AP Psychology|T770A1|T770A2|-|w
AP African American Studies|T780A1|T780A2|/|wb
Comparative Religions|T79011|T79012|/|
Cultural Anthropology|T81011|T81012|/|
Blended Humanities 1|T830G1||/|wb
Blended Humanities 2||T840G2|/|wb`,
'World Languages': `
American Sign Language 1|W11011|W11012|-|
American Sign Language 2|W12011|W12012|-|
American Sign Language 3|W13011|W13012|-|
American Sign Language 4|W14011|W14012|-|
Chinese-Mandarin 1|W21011|W21012|-|
Chinese-Mandarin 2|W22011|W22012|-|
Chinese-Mandarin 3|W23011|W23012|-|
Blended Chinese-Mandarin 4|W240G1|W240G2|-|wb
Blended AP Chinese L&C|W250T1|W250T2|-|wb
Modern Chinese Literature|W270W1|W270W2|-|w
French 1|W31011|W31012|-|
French 2|W32011|W32012|-|
French 3|W33011|W33012|-|
Blended French 4|W340G1|W340G2|-|wb
AP French Lang & Culture|W360A1|W360A2|-|w
German 1|W41011|W41012|-|
German 2|W42011|W42012|-|
German 3|W43011|W43012|-|
German 4|W440W1|W440W2|-|w
German 5|W450E1|W450E2|-|d
Spanish 1|W81011|W81012|-|
Spanish 2|W82011|W82012|-|
Spanish 3|W83011|W83012|-|
Blended Spanish 3|W830N1|W830N2|-|b
Spanish 4|W840W1|W840W2|-|w
Blended Spanish 4|W840G1|W840G2|-|wb
Spanish 5|W850E1|W850E2|-|d
Blended Spanish 5|W850G1|W850G2|-|db
Spanish L&C Spanish Speaker|W85511|W85512|-|w
AP Spanish L&C|W860A1|W860A2|-|w
Blended AP Spanish Lit|W870T1|W880T2|-|wb
Blended Spanish for Prof|W880G1||/|wb
Blended Spanish Film & Lit||W885G2|/|wb`,
'Art': `
Drawing 1|A16011|A16012|/|
Drawing 2|A19011|A19012|/|
Adv Drawing & Painting|A20011|A20012|/|
Painting 1|A22011|A22012|/|
Painting 2|A23011|A23012|/|
Ceramics 1|A37011|A37012|/|
Ceramics 2|A38011|A38012|/|
Adv Ceramics & Sculpture|A39011|A39012|/|
Jewelry/Metals 1|A43011|A43012|/|
Jewelry/Metals 2|A44011|A44012|/|
Adv Jewelry & Metals|A45011|A45012|/|
Photography 1|A50011|A50012|/|
Photography 2 (Traditional)|A51011|A51012|/|
Adv Photography|A52011|A52012|/|
Photography 2 (Digital)|A54011|A54012|/|
Film & Video Arts 1|A55511|A55512|/|
Film & Video Arts 2|A56511|A56512|/|
Adv Film & Video Arts|A567N1|A567N2|/|
Digital Art 1|A57011|A57012|/|
Digital Art 2|A58011|A58012|/|
Adv Digital Art|A59011|A59012|/|
Sculpture 1|A63011|A63012|/|
Sculpture 2|A64011|A64012|/|
AP Art History|A910A1|A910A2|-|w
AP Drawing|A930A1|A930A2|-|w
AP Studio Art 2D Design|A935A1|A935A2|-|w
AP Studio Art 3D|A940A1|A940A2|-|w
Adapted Art Leaders|A95011|A95012|/|a`,
'Music': `
Band|N10011|N10012|-|
Intermediate Band|N12011|N12012|-|
Advanced Band|N17011|N17012|-|
Orchestra|N30011|N30012|-|
Intermediate Orchestra|N31011|N31012|-|
Advanced Orchestra|N34011|N34012|-|
Treble Choir|N38011|N38012|-|
Intermediate Treble Choir|N42011|N42012|-|
Advanced Treble Choir|N46011|N46012|-|
Bass Choir|N50011|N50012|-|
Mixed Choir|N54011|N54012|-|
Advanced Mixed Choir|N62011|N62012|-|
Music Theory 1|N66011|N66012|/|
AP Music Theory|N700A1|N700A2|-|w
Music Production 1|N76011|N76012|/|
Music Production 2|N77011|N77012|/|
Adapted Music Leaders|N95011|N95012|/|a
Adapted Music|N95071|N95072|/|`,
'Theater': `
Acting|E10011|E10012|/|
Advanced Acting|E13011|E13012|/|
Play Production|E16011|E16012|/|`,
'Business & Computing': `
Intro to Business|B10011|B10012|/|d
Accounting 1|B240B1|B240B2|-|d
Honors College Acct|B260C1|B260C2|-|w
Marketing|B30011|B30012|/|d
Blended Adv Marketing||B320N2|/|bc
Blended Social Media Market|B340D1|B340D2|/|db
Business INCubatoredu|B370W1|B370W2|-|w
Blended ACCELeratoredu|B375G1|B375G2|-|wb
Business Law|B38011|B38012|/|
International Business|B40011|B40012|/|
Computer Programming 1|B44011|B44012|/|
Computer Programming 2||B46012|/|d
Game Design||B48012|/|
AP Computer Science A|B560A1|B560A2|-|w
Software Eng 1|B580W1||/|w
Blended Software Eng 2||B590G2|/|wb`,
'Consumer Economics': `
Consumer Economics|B70011|B70012|/|
Online Consumer Economics|B700M1|B700M2|/|o
Blended Consumer Economics|B700N1|B700N2|/|b`,
'Family & Consumer Science': `
Fashion Merchandising||F100D2|/|d
Fashion Design|F14011|F14012|/|
Culinary Arts & Nutrition 1|F22011|F22012|/|
Culinary Arts & Nutrition 2|F26011|F26012|/|
Culinary Arts & Nutrition 3|F27011|F27012|/|
Cooking for Wellness|F300D1|F300D2|/|d
Interior Design|F34011||/|
Human Growth & Develop|F42011|F42012|/|
Early Childhood Education 1|F460B1|F460B2|/|
Early Childhood Education 2||F500B2|/|
Adult Living/Prsl Relationships|F54011|F54012|/|
Intro to Teaching 1|F580D1||/|d
Intro to Teach 2||F620D2|/|d2a
Intro to Health Occupations|F66011||/|d
Health Occs||F700D2|/|d2a`,
'Tech & Engineering': `
Intro to Plant Systems|J110D1||/|d
Floral & Plant Industries||J150D2|/|d
Food Sustainability|J155D1|J155D2|/|d
Greenhouse Food Production|J180D1|J180D2|/|d
Companion Animal Science 1|J20011|J20012|/|
Companion Animal Science 2||J22012|/|
Veterinary Science|J23011|J23012|-|
Electronics|J420D1|J420D2|-|d
Information TechSystems 1|J450D1|J450D2|/|d
Information TechSystems 2||J470D2|/|d
Blended PLTW Cybersecurity|J490G1|J490G2|-|db
Workshop Elements|J50011|J50012|/|
Workshop Studio|J53011|J53012|-|
Geometry in Const|J55011|J55012|-|2
PLTW Intro Engineering Des|J610D1|J610D2|-|w
Research & Design|J64011|J64012|-|
Auto 1 Engine & Maint|J70011|J70012|/|d
Auto 2 Mechanics|J72011|J72012|/|
Auto 3 Service|J74011|J74012|-|`,
'PE, Health & Driver Ed': `
PE 1|P10011|P10012|-|
PE 2|P20011|P20012|/|
PE 2 Leadership|P24011|P24012|/|
Competitive Team Sports|P40011|P40012|/|
Studio Fitness Mind & Body|P40211|P40212|/|
Self Defense|P40311|P40312|/|
Online PE|P350M1|P350M2|/|o
Adventure 1|P42011|P42012|/|
Adventure 2||P42512|/|
Strength & Performance|P44011|P44012|/|
PE Fitness|P50011|P50012|/|
PE Leader Training|P61011|P61012|-|a
PE Leader|P62011|P62012|-|
Sports Medicine 1|P63011|P63012|/|
Sports Medicine 2|P63511|P63512|/|
Lifeguard Training|P75011|P75012|/|
Adapted PE Leaders|P87011|P87012|/|a
Health|H10011|H10012|/|
Online Health|H100M1|H100M2|/|o
Blended Health|H100N1|H100N2|/|b
Advanced Health|H50011|H50012|/|
Driver Education|D10011|D10012|/|`,
'Capstones': `
Blended Visual Arts Capstone|A980G1|A980G2|/|ba
Blended Career Internship|B870N1|B870N2|/|ba
Music Capstone|N980W1|N990W2|/|a
Blended STEM Capstone|S980N1|S980N2|/|ba
Blended Humanities Capstone|T980N1|T980N2|/|ba`,
'Technology Center of DuPage': `
Autobody Repair & Finishing|J760D1|J760D2|-|a
Construction Trades|J780D1|J780D2|-|a
Cosmetology|F780D1|F780D2|-|a
Criminal Justice|J820D1|J820D2|-|a
Fire Science|J800D1|J800D2|-|a
Emergency Med Training|J810D1|J810D2|-|a
HVAC/Residential Wiring|J790D1|J790D2|-|a
Medical & Health Careers|F800D1|F800D2|-|a
Multimedia & TV Production|A800D1|A800D2|-|a
Nursing Assistant Training|F820D1|F820D2|-|a
Prof Cooking, Baking, Service|F860D1|F860D2|-|a
Welding Technology|J785D1|J785D2|-|a`
};
// Subject colors a student can pick from: [name, light, dark]
const COLORS = {
red:['#ff3b30','#ff453a'], orange:['#ff9500','#ff9f0a'], yellow:['#ffcc00','#ffd60a'], green:['#34c759','#30d158'], teal:['#30b0c7','#40cbe0'],
blue:['#007aff','#0a84ff'], purple:['#af52de','#bf5af2'], pink:['#ff6fae','#ff85bb'], brown:['#a2845e','#ac8e68'], black:['#1c1c1e','#f2f2f7'], gray:['#c7c7cc','#48484a']};
// The five subjects with a color, and what each starts as. Everything else stays gray.
const TINT = {'English':'yellow','Math':'red','Science':'teal','Social Studies':'blue','World Languages':'green'};

const COURSES = [
  {id:'lunch', name:'Lunch', dept:'Open periods', year:true, span:1, open:true, tags:[]},
  {id:'study', name:'Study hall', dept:'Open periods', year:true, span:1, open:true, tags:[]}
];
for (const [dept, text] of Object.entries(CATALOG)) for (const line of text.trim().split('\n')) {
  const [name, a, b, type, f] = line.split('|');
  const tags = [];
  if (f.includes('d')) tags.push('Dual credit'); else if (f.includes('w')) tags.push('Weighted');
  if (f.includes('b') && !name.startsWith('Blended')) tags.push('Blended');
  if (f.includes('a')) tags.push('Application');
  if (f.includes('2')) tags.push('2 periods');
  if (f.includes('c')) tags.push('At Central');
  COURSES.push({id:(a||b)+(f.includes('b')?'b':''), name, a, b, dept, year:type==='-', span:f.includes('2')?2:1, weighted:/[wd]/.test(f), tags});
}
const BY_ID = Object.fromEntries(COURSES.map(c => [c.id, c]));
