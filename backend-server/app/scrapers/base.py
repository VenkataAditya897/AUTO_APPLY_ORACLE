from abc import ABC, abstractmethod

class BaseScraper(ABC):

    source_name = "unknown"

    @abstractmethod
    def run(self):
        pass