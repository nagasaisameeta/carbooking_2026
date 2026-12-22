
function selectCar(carName) {
    document.getElementById("car").value = carName;

    document.getElementById("booking")
        .scrollIntoView({ behavior: "smooth" });
}

document.getElementById("bookingForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        const name = document.getElementById("name").value;
        const car = document.getElementById("car").value;
        const date = document.getElementById("date").value;

        document.getElementById("message").textContent =
            "Thank you " + name +
            "! Your " + car +
            " booking request is received for " + date + ".";

        this.reset();
    });

