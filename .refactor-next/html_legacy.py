from html.parser import HTMLParser
from pathlib import Path

class Element:
    def __init__(self, tag, attrs=()):
        self.tag = tag
        self.attrs = dict(attrs)
        self.children = []
    def get(self, name):
        return self.attrs.get(name)
    def find(self, tag):
        return next((n for n in self.children if isinstance(n, Element) and n.tag == tag), None)
    def walk(self, tag=None, **attrs):
        for item in self.children:
            if not isinstance(item, Element):
                continue
            if (tag is None or tag == item.tag) and all(item.get(k) == v for k, v in attrs.items()):
                yield item
            yield from item.walk(tag, **attrs)
    def text_content(self):
        return ''.join(c if isinstance(c, str) else c.text_content() for c in self.children)

class Reader(HTMLParser):
    void = {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = [Element('__root__')]
    def handle_starttag(self, tag, attrs):
        child = Element(tag, attrs)
        self.stack[-1].children.append(child)
        if tag not in self.void:
            self.stack.append(child)
    def handle_startendtag(self, tag, attrs):
        self.stack[-1].children.append(Element(tag, attrs))
    def handle_endtag(self, tag):
        for index in range(len(self.stack)-1, 0, -1):
            if self.stack[index].tag == tag:
                del self.stack[index:]
                break
    def handle_data(self, value):
        self.stack[-1].children.append(value)

def read(path):
    reader = Reader()
    reader.feed(Path(path).read_text(encoding='utf-8'))
    reader.close()
    return reader.stack[0]
