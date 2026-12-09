import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from api_common import JsonHandlerBase, handle_parse


class handler(JsonHandlerBase):
    def do_POST(self):
        self.run_json_action(lambda: handle_parse(self.read_json_body()))
