import json
import re
from pathlib import Path
import fitz

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path('C:/Users/user/Downloads/Telegram Desktop/READING MOCK TEST.pdf')
OUT = ROOT / 'output/reading-mock-test'
OUT.mkdir(parents=True, exist_ok=True)
doc = fitz.open(SOURCE)

def clean(s):
    s = re.sub(r'@ieltswithkhmdv\s*', '', s)
    s = re.sub(r'(?<=[A-Za-z])\ufffd(?=[A-Za-z])', "'", s)
    s = s.replace('\ufffd100', '£100').replace('\ufffdsoft engineers\ufffd', '“soft engineers”')
    return s.replace('\ufffd', '—')

pages = [clean(p.get_text(sort=True)) for p in doc]
def prose(indices, start, sectioned=False):
    text = '\n\n'.join(pages[i] for i in indices)
    text = text[text.index(start):]
    if sectioned:
        text = re.sub(r'\s+', ' ', text).strip()
        return [p.strip() for p in re.split(r'(?=\b[B-G] (?:Engineers|Worse|Specialists|The Dutch|Water use|Could this))', text)]
    chunks = [re.sub(r'\s+', ' ', p).strip() for p in re.split(r'\n\s*\n', text)]
    # Join paragraphs interrupted by a physical page break or source formatting.
    result = []
    for p in chunks:
        if not p:
            continue
        if result and (p[0].islower() or result[-1].endswith('completely')):
            result[-1] += ' ' + p
        else:
            result.append(p)
    return result

passages = [
    dict(title='In Deep Water', subtitle='Scientists are learning more about the sea floor around New Zealand', paragraphs=prose([0,1], 'While we know'), first=1, last=13),
    dict(title='Keeping the water away', subtitle='New approaches to flood control', paragraphs=prose([3,4,5], 'A Recently', True), first=14, last=26),
    dict(title="Tasmania’s Museum of Old and New Art", subtitle='Katelin Butler, returning to her home city of Hobart, reflects on how a new museum has brought about change.', paragraphs=prose([8,9], 'As an eighteen-year-old'), first=27, last=40)
]
groups=[]
def group(a,b,instruction,questions,options=None,heading=None,context=None):
    groups.append(dict(first=a,last=b,instruction=instruction,questions=[dict(number=a+i,text=t) for i,t in enumerate(questions)],options=options,heading=heading,context=context))

group(1,7,'Do the following statements agree with the information given in Reading Passage 1? TRUE: the statement agrees with the information. FALSE: the statement contradicts the information. NOT GIVEN: there is no information on this.',[
'Research trawls in the deepest oceans tend to produce important findings.',
'In New Zealand, research into land biodiversity is better funded than ocean research.',
'The takahe bird was first recorded as a species in 1948.',
'Museums only display a small number of their specimens from the deep ocean.',
'Filming specimens gives accurate information about the normal behaviour of their species.',
'Scientists disagree about the swimming speed of giant squid.',
'The approach used by deep-sea biologists is similar to that used in police investigations.'
],['TRUE','FALSE','NOT GIVEN'])
group(8,13,'Complete the notes below. Choose ONE WORD ONLY from the passage for each answer.',[
'Seamounts · The Bollons Seamount is unusual because of its ____ .',
'Seamounts · Seamounts are home to many species, perhaps because there is more food and less ____ .',
'Seamounts · The Chatham Rise is considered a good place for ____ by local people.',
'Canyons · The presence of whales in Goose Bay has resulted in the development of ____ .',
'Canyons · A species of ____ has been discovered near Dunedin.',
'Canyons · One canyon near Canada was formed when a big ____ started a current in 1929.'
])
group(14,19,'Reading Passage 2 has seven paragraphs, A–G. Which paragraph contains the following information? Write the correct letter, A–G.',[
'how legislation has forced building designers to improve water use',
'two reasons why one river was isolated from its food plain',
'how natural water courses in the past assisted flood control',
'an example of flood control on one river, affecting three countries',
'a country which has partly destroyed one of its most typical features in order to control water',
"the writer’s comment on the comparative cost effectiveness of traditional flood control and newer methods"
],list('ABCDEFG'))
group(20,21,'Choose TWO letters A–E. According to the article, which TWO of these statements are true of the new approach to flood control?',[
'First letter','Second letter'
],['A','B','C','D','E'],context=[
'A  It aims to slow the movement of water to the sea.',
'B  It aims to channel water more directly into rivers.',
'C  It will cost more than twice as much as former measures.',
'D  It will involve the loss of some areas of land.',
'E  It has been tested only in The Netherlands.'
])
group(22,26,'Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.',[
'Some of the most severe floods for many centuries have recently occurred in parts of ____ .',
'The Rhine and the ____ rivers have experienced similar problems with water control.',
'An area near Oxford will flooded to protect the city of ____ .',
'Planners who wish to allow water to pass more freely through city surfaces are called ____ .',
'A proposal for part of the city of ____ could show whether small-scale water projects could apply on a large scale.'
])
group(27,32,'Do the following statements agree with the claims of the writer in Reading Passage 3? YES: the statement agrees with the claims of the writer. NO: it contradicts the claims of the writer. NOT GIVEN: it is impossible to say what the writer thinks about this.',[
'The writer changed her mind about spending time in Tasmania.',
'Andrew Bain believes that the effect MONA had on Hobart was immediate.',
"Other factors have contributed as much as MONA to Hobart’s transformation.",
'The Tourism Industry Council of Tasmania works closely with the director of MONA.',
"Many local residents are writing to The Mercury expressing concern about the length of tourists’ stays in Hobart.",
'Tourists now regard MONA as a starting point for longer trips in Tasmania.'
],['YES','NO','NOT GIVEN'])
mc=[
('Luke Martin plans to promote tourism in Tasmania by', ['focusing more on MONA as the leading attraction.','combining trips to MONA with visits to other galleries.','encouraging visitors to do activities that are not connected with art galleries.',"improving the quality of promotional information about Tasmania’s galleries."]),
('According to the writer, what is especially interesting about MONA?', ['the man who founded the gallery','its location close to a river',"visitors’ responses to the gallery spaces",'the striking architecture of the building']),
('Why do visitors spend a long time at the gallery?', ['There is a great number of exhibits.','Visitors tend to come in family groups.','Many of the works are difficult to understand.','The gallery has a physical effect on visitors.']),
('What does the writer say about the visitors to MONA?', ['Older people spend longer there than younger people do.','A wide variety of people are interested in MONA.','The majority of visitors are young people.','The visitors are representative of gallery enthusiasts generally.']),
('Why does the writer mention the coins at MONA?', ['to illustrate how interesting they are to visitors to modern galleries','to explain why they are displayed in a separate section of the gallery',"to argue that Walsh’s collection is among the best in the world",'to express admiration for the way that the exhibits are presented'])]
for n,(question,opts) in enumerate(mc,33):
    group(n,n,'Choose the correct letter, A, B, C or D.',[question],[f'{chr(65+i)}  {t}' for i,t in enumerate(opts)])
group(38,40,'Complete the summary using the list of words, A–H, below. Write the correct letter, A–H.',[
'Answer 38','Answer 39','Answer 40'
],['A  challenge','B  pipe','C  visual','D  contribution','E  lasting','F  essential','G  ambition','H  attraction'],heading='The Bilbao Effect',context=[
"MONA has huge appeal for visitors to Hobart, just as Gehry’s Guggenheim Museum has for Bilbao. While MONA may lack the 38 ____ effect of the Guggenheim, David Walsh explains that MONA’s architect had a different objective when designing MONA: unlike the architectural showcasing of the Guggenheim, with MONA there was a major 39 ____ that needed to be dealt with; the gallery was set beneath the ground. In any case, both galleries have transformed their cities, just as successful public buildings have for thousands of years. It remains to be seen how the 40 ____ of David Walsh will be expanded upon in Tasmania."
])
data=json.dumps(dict(passages=passages,groups=groups),ensure_ascii=False).replace('</','<\\/')
marking=json.loads((ROOT/'scripts/reading-mock-key.json').read_text(encoding='utf-8'))
assert len(marking['answers']) == len(marking['explanations']) == 40
template=(ROOT/'scripts/reading-mock-template.html').read_text(encoding='utf-8')
html=(template.replace('__TEST_DATA__',data)
      .replace('__MARKING_DATA__',json.dumps(marking,ensure_ascii=False).replace('</','<\\/'))
      .replace('__GRADING_CODE__',(ROOT/'scripts/reading-mock-grading.js').read_text(encoding='utf-8'))
      .replace('__PARAGRAPH_MATCHING__',(ROOT/'scripts/reading-paragraph-matching.js').read_text(encoding='utf-8'))
      .replace('__IMAGE_EXPORT_CODE__',(ROOT/'scripts/reading-result-image.js').read_text(encoding='utf-8')))
(OUT/'IELTS-Reading-Mock.html').write_text(html,encoding='utf-8')
assert [q['number'] for g in groups for q in g['questions']]==list(range(1,41))
assert len(passages[1]['paragraphs'])==7
print(json.dumps({'file':str(OUT/'IELTS-Reading-Mock.html'),'paragraphs':[len(p['paragraphs']) for p in passages],'questions':40}))
